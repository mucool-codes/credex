import { describe, expect, it, vi } from "vitest";
import type { IntakeGuard } from "@/lib/intake/guard";
import { MODELS } from "@/lib/pricing/registry";
import { createAsk, type AskModel } from "./call";
import { estimateCallUsd } from "./cost";
import { MAX_SPOTCHECK_CHARS } from "./limits";
import { resolveSlug } from "./models";
import { runSpotcheck } from "./run";

const [a, b] = [MODELS[0], MODELS[3]];
const guard = (over: Partial<IntakeGuard> = {}) => {
  const settle = vi.fn(async () => {});
  const reserve = vi.fn<IntakeGuard["reserveLlmSpend"]>(async () => ({ allowed: true, reservationId: "r1" }));
  const g: IntakeGuard = { checkRateLimit: async () => ({ allowed: true }), reserveLlmSpend: reserve, settleLlmSpend: settle, ...over };
  return { g, settle, reserve };
};
const input = { prompt: "Summarise this ticket", currentModelId: a.id, recommendedModelId: b.id };
const slugs = (id: string) => `vendor/${id.split("/")[1]}`;
const okAsk = () => vi.fn<AskModel>(async (slug) => ({ status: "ok", text: `answer from ${slug}`, costUsd: 0.001, latencyMs: 5 }));

describe("spot-check", () => {
  it("reserves both models' worst-case cost from their registry prices before any call", async () => {
    const { g, reserve } = guard();
    const ask = okAsk();
    const order: string[] = [];
    reserve.mockImplementation(async () => (order.push("reserve"), { allowed: true, reservationId: "r1" }));
    ask.mockImplementation(async () => (order.push("call"), { status: "ok", text: "x", costUsd: 0.001, latencyMs: 1 }));
    await runSpotcheck(input, "1.1.1.1", { guard: g, ask, slugFor: slugs });
    expect(order).toEqual(["reserve", "call", "call"]);
    expect(reserve.mock.calls[0][0]).toBeCloseTo(estimateCallUsd(a, input.prompt.length) + estimateCallUsd(b, input.prompt.length), 10);
  });

  it("falls back without calling any model when rate limited, capped or unconfigured", async () => {
    const ask = okAsk();
    const limited = await runSpotcheck(input, "ip", { guard: guard({ checkRateLimit: async () => ({ allowed: false, retryAfterSec: 30 }) }).g, ask, slugFor: slugs });
    const capped = await runSpotcheck(input, "ip", { guard: guard({ reserveLlmSpend: async () => ({ allowed: false }) }).g, ask, slugFor: slugs });
    const off = await runSpotcheck(input, "ip", { guard: guard().g, ask: null, slugFor: slugs });
    const broken = await runSpotcheck(input, "ip", { guard: guard({ checkRateLimit: async () => { throw new Error("db down"); } }).g, ask, slugFor: slugs });
    expect([limited, capped, off, broken].map((r) => !r.ok && r.reason)).toEqual(["rate_limited", "cap_reached", "not_configured", "cap_reached"]);
    expect(ask).not.toHaveBeenCalled();
  });

  it("rejects empty, over-long, unknown-model and same-model requests before touching the guard", async () => {
    const { g, reserve } = guard();
    const run = (over: object) => runSpotcheck({ ...input, ...over }, "ip", { guard: g, ask: okAsk(), slugFor: slugs });
    const reasons = await Promise.all([run({ prompt: "  " }), run({ prompt: "x".repeat(MAX_SPOTCHECK_CHARS + 1) }), run({ recommendedModelId: "nope/none" }), run({ recommendedModelId: a.id })]);
    expect(reasons.map((r) => !r.ok && r.reason)).toEqual(["invalid", "too_long", "invalid", "same_model"]);
    expect(reserve).not.toHaveBeenCalled();
  });

  it("shows a model as unavailable instead of substituting another model's answer, and settles the reservation", async () => {
    const { g, settle } = guard();
    const ask: AskModel = async (slug) =>
      slug.endsWith(a.id.split("/")[1]) ? { status: "unavailable", reason: "no_credits", mayHaveSpent: false } : { status: "ok", text: "mine", costUsd: 0.002, latencyMs: 3 };
    const r = await runSpotcheck(input, "ip", { guard: g, ask, slugFor: slugs });
    expect(r.ok && r.current.answer).toEqual({ status: "unavailable", reason: "no_credits", mayHaveSpent: false });
    expect(r.ok && r.recommended.answer.status).toBe("ok");
    expect(settle).toHaveBeenCalledWith("r1", 0.002);
  });

  it("never calls a model that has no known slug", async () => {
    const { g } = guard();
    const ask = okAsk();
    const r = await runSpotcheck(input, "ip", { guard: g, ask, slugFor: () => null });
    expect(r.ok && [r.current.answer, r.recommended.answer].every((x) => x.status === "unavailable")).toBe(true);
    expect(ask).not.toHaveBeenCalled();
  });

  it("maps a 402 to no_credits, rejects an answer served by a different model, and never sends the key anywhere but the header", async () => {
    const f402 = vi.fn(async () => new Response("{}", { status: 402 })) as unknown as typeof fetch;
    expect(await createAsk({ OPENROUTER_API_KEY: "k" }, f402)!("vendor/m", "hi")).toMatchObject({ status: "unavailable", reason: "no_credits", mayHaveSpent: false });
    const other = vi.fn(async () => new Response(JSON.stringify({ model: "other/model", choices: [{ message: { content: "hi" } }] }), { status: 200 })) as unknown as typeof fetch;
    expect(await createAsk({ OPENROUTER_API_KEY: "k" }, other)!("vendor/m", "hi")).toMatchObject({ status: "unavailable", reason: "model_unavailable" });
    const good = vi.fn(async () => new Response(JSON.stringify({ model: "vendor/m", choices: [{ message: { content: "hello" } }], usage: { cost: 0.01 } }), { status: 200 })) as unknown as typeof fetch;
    expect(await createAsk({ OPENROUTER_API_KEY: "k" }, good)!("vendor/m", "hi")).toMatchObject({ status: "ok", text: "hello", costUsd: 0.01 });
    const sent = JSON.parse(((good as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(sent.provider).toEqual({ allow_fallbacks: false });
    expect(createAsk({ OPENROUTER_API_KEY: " " })).toBeNull();
  });

  it("reads slug overrides from the env value and ignores malformed ones", () => {
    expect(resolveSlug("anthropic/fable-5.2", JSON.stringify({ "anthropic/fable-5.2": "anthropic/claude-x" }))).toBe("anthropic/claude-x");
    expect(resolveSlug("anthropic/fable-5.2", "{not json")).toBeNull();
    expect(resolveSlug("anthropic/fable-5.2", JSON.stringify({ "anthropic/fable-5.2": "no slash or ../" }))).toBeNull();
    expect(resolveSlug("groq/gpt-oss-120b", undefined)).toBe("openai/gpt-oss-120b");
  });
});
