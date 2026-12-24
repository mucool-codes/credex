import { describe, expect, it, vi } from "vitest";
import { parseFormLines } from "@/lib/form/form-lines";
import { MODELS } from "@/lib/pricing/registry";
import type { IntakeGuard } from "./guard";
import { createOpenRouterCall, type LlmCall } from "./llm";
import { MAX_INTAKE_CHARS } from "./limits";
import { parseIntakeReply, runIntake } from "./run";

const modelId = MODELS[0].id;
const validLine = {
  namedModel: MODELS[0].name,
  modelId,
  requestsPerMonth: 40000,
  avgInputTokens: 1200,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixPct: 50,
  batchablePct: 0,
  inferred: ["avgOutputTokens"],
};
const validReply = JSON.stringify({ lines: [validLine] });

const allowAll = (): IntakeGuard & { settle: ReturnType<typeof vi.fn> } => {
  const settle = vi.fn(async () => {});
  return {
    checkRateLimit: async () => ({ allowed: true }),
    reserveLlmSpend: async () => ({ allowed: true, reservationId: "r1" }),
    settleLlmSpend: settle,
    settle,
  };
};
const llmReturning = (content: string): LlmCall => vi.fn(async () => ({ content, costUsd: 0.001 }));

describe("LLM output validation", () => {
  it("accepts valid output, including a code fence, and the lines pass the engine's own schema", () => {
    const parsed = parseIntakeReply("```json\n" + validReply + "\n```");
    expect(parsed?.lines).toHaveLength(1);
  });

  it("rejects malformed JSON, extra fields, out-of-range numbers and unknown models", () => {
    expect(parseIntakeReply("sure! here you go")).toBeNull();
    expect(parseIntakeReply(JSON.stringify({ lines: [{ ...validLine, extra: 1 }] }))).toBeNull();
    expect(parseIntakeReply(JSON.stringify({ lines: [{ ...validLine, batchablePct: 150 }] }))).toBeNull();
    expect(parseIntakeReply(JSON.stringify({ lines: [{ ...validLine, requestsPerMonth: -5 }] }))).toBeNull();
    expect(parseIntakeReply(JSON.stringify({ lines: [{ ...validLine, modelId: "openai/gpt-99" }] }))).toBeNull();
    expect(parseIntakeReply(JSON.stringify({ lines: [{ ...validLine, taskType: "poetry" }] }))).toBeNull();
    expect(parseIntakeReply(JSON.stringify({ lines: [] }))).toBeNull();
    expect(parseIntakeReply(JSON.stringify({ lines: [validLine], note: "hi" }))).toBeNull();
  });

  it("invalid output triggers the manual-form fallback instead of an error", async () => {
    const r = await runIntake("we call an LLM", "1.2.3.4", { guard: allowAll(), llm: llmReturning('{"lines":[{"bad":true}]}') });
    expect(r).toMatchObject({ ok: false, reason: "invalid_output" });
    if (!r.ok) expect(r.message).toMatch(/form by hand/);
  });
});

describe("intake flow", () => {
  it("returns editable form lines with inferred fields marked, ready for review", async () => {
    const guard = allowAll();
    const r = await runIntake("chatbot, 40k chats a month", "1.2.3.4", { guard, llm: llmReturning(validReply) });
    if (!r.ok) throw new Error("expected ok");
    expect(r.lines[0].inferred).toEqual(["avgOutputTokens"]);
    expect(r.lines[0].repeatedPrefixPct).toBe("50");
    expect(parseFormLines(r.lines).ok).toBe(true);
    expect(guard.settle).toHaveBeenCalledWith("r1", 0.001);
  });

  it("marks a missing model as inferred and fills a default", async () => {
    const reply = JSON.stringify({ lines: [{ ...validLine, namedModel: null, modelId: null, inferred: [] }] });
    const r = await runIntake("x", "ip", { guard: allowAll(), llm: llmReturning(reply) });
    if (!r.ok) throw new Error("expected ok");
    expect(r.lines[0].inferred).toContain("modelId");
    expect(MODELS.some((m) => m.id === r.lines[0].modelId)).toBe(true);
  });

  it("rejects empty and over-long input before touching the guard or the LLM", async () => {
    const llm = vi.fn();
    const guard = allowAll();
    const spy = vi.spyOn(guard, "checkRateLimit");
    expect(await runIntake("  ", "ip", { guard, llm })).toMatchObject({ reason: "empty" });
    expect(await runIntake("a".repeat(MAX_INTAKE_CHARS + 1), "ip", { guard, llm })).toMatchObject({ reason: "too_long" });
    expect(await runIntake(42, "ip", { guard, llm })).toMatchObject({ reason: "empty" });
    expect(spy).not.toHaveBeenCalled();
    expect(llm).not.toHaveBeenCalled();
  });

  it("falls back, without calling the LLM, when rate limited, capped, unconfigured, or the guard errors", async () => {
    const llm = vi.fn(async () => ({ content: validReply }));
    const base = allowAll();
    expect(await runIntake("x", "ip", { guard: { ...base, checkRateLimit: async () => ({ allowed: false, retryAfterSec: 30 }) }, llm })).toMatchObject({ reason: "rate_limited", retryAfterSec: 30 });
    expect(await runIntake("x", "ip", { guard: { ...base, reserveLlmSpend: async () => ({ allowed: false }) }, llm })).toMatchObject({ reason: "cap_reached" });
    expect(await runIntake("x", "ip", { guard: { ...base, reserveLlmSpend: async () => { throw new Error("db down"); } }, llm })).toMatchObject({ reason: "cap_reached" });
    expect(await runIntake("x", "ip", { guard: base, llm: null })).toMatchObject({ reason: "not_configured" });
    expect(llm).not.toHaveBeenCalled();
  });

  it("says the helper is unavailable, not that the visitor used it too much, when the limiter has no store", async () => {
    const llm = vi.fn(async () => ({ content: validReply }));
    const guard = { ...allowAll(), checkRateLimit: async () => ({ allowed: false, retryAfterSec: 60, reason: "unavailable" as const }) };
    const r = await runIntake("x", "ip", { guard, llm });
    expect(r).toMatchObject({ ok: false, reason: "limiter_unavailable" });
    if (!r.ok) {
      expect(r.message).toMatch(/unavailable right now/);
      expect(r.message).not.toMatch(/used the AI helper a lot/);
    }
    expect(llm).not.toHaveBeenCalled(); // still fails closed
  });

  it("falls back and still settles the reservation when the LLM call fails", async () => {
    const guard = allowAll();
    const llm: LlmCall = async () => {
      throw new Error("timeout");
    };
    expect(await runIntake("x", "ip", { guard, llm })).toMatchObject({ reason: "llm_error" });
    expect(guard.settle).toHaveBeenCalledWith("r1", 0.05);
  });
});

describe("OpenRouter client", () => {
  it("is off without a key or model", () => {
    expect(createOpenRouterCall({})).toBeNull();
    expect(createOpenRouterCall({ OPENROUTER_API_KEY: "k" })).toBeNull();
  });

  it("returns content and provider cost, and maps HTTP errors to a thrown error", async () => {
    const ok = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }], usage: { cost: 0.002 } })));
    const call = createOpenRouterCall({ OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "m" }, ok as unknown as typeof fetch)!;
    expect(await call("s", "u")).toEqual({ content: "{}", costUsd: 0.002 });
    const bad = vi.fn(async () => new Response("no", { status: 500 }));
    const call2 = createOpenRouterCall({ OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "m" }, bad as unknown as typeof fetch)!;
    await expect(call2("s", "u")).rejects.toThrow();
  });
});

describe("OpenRouter diagnostics", () => {
  it("surfaces the provider's status and message, and never the key", async () => {
    const f = vi.fn(async () => new Response('{"error":{"message":"response_format not supported"}}', { status: 400 }));
    const call = createOpenRouterCall({ OPENROUTER_API_KEY: "sk-secret", OPENROUTER_MODEL: "m" }, f as unknown as typeof fetch)!;
    const err = await call("s", "u").catch((e: Error) => e);
    expect((err as Error).message).toContain("400");
    expect((err as Error).message).toContain("response_format not supported");
    expect((err as Error).message).not.toContain("sk-secret");
  });

  it("trims whitespace from env values so a pasted newline cannot break the header", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }] })));
    const call = createOpenRouterCall({ OPENROUTER_API_KEY: "k\n", OPENROUTER_MODEL: " m \n" }, f as unknown as typeof fetch)!;
    await call("s", "u");
    const init = f.mock.calls[0] as unknown as [string, RequestInit];
    expect((init[1].headers as Record<string, string>).Authorization).toBe("Bearer k");
    expect(JSON.parse(init[1].body as string).model).toBe("m");
  });

  it("asks the provider to skip reasoning, because extraction does not need it and reasoning made free models miss the timeout", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }] })));
    const call = createOpenRouterCall({ OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "m" }, f as unknown as typeof fetch)!;
    await call("s", "u");
    const init = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init[1].body as string).reasoning).toEqual({ enabled: false });
  });
});

describe("key diagnostics", () => {
  it("reports the shape of a rejected key without revealing it, and strips pasted quotes", async () => {
    const f = vi.fn(async () => new Response('{"error":{"message":"Missing Authentication header"}}', { status: 401 }));
    const call = createOpenRouterCall({ OPENROUTER_API_KEY: '"sk-or-v1-abc123"', OPENROUTER_MODEL: "m" }, f as unknown as typeof fetch)!;
    const err = (await call("s", "u").catch((e: Error) => e)) as Error;
    expect(err.message).toContain("length 15");
    expect(err.message).toContain("starts with sk-or-: true");
    expect(err.message).not.toContain("abc123");
    const init = f.mock.calls[0] as unknown as [string, RequestInit];
    expect((init[1].headers as Record<string, string>).Authorization).toBe("Bearer sk-or-v1-abc123");
  });
});

describe("body read diagnostics", () => {
  it("tells a non-JSON body apart from a timeout, without logging content", async () => {
    const html = vi.fn(async () => new Response("<html>gateway</html>", { headers: { "content-type": "text/html" } }));
    const c1 = createOpenRouterCall({ OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "m" }, html as unknown as typeof fetch)!;
    const e1 = (await c1("s", "u").catch((e: Error) => e)) as Error;
    expect(e1.message).toContain("not JSON");
    expect(e1.message).toContain("text/html");
    expect(e1.message).not.toContain("gateway");
    const slow = vi.fn(async () => ({ ok: true, headers: new Headers(), text: async () => { throw new DOMException("timed out", "TimeoutError"); } }) as unknown as Response);
    const c2 = createOpenRouterCall({ OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "m" }, slow as unknown as typeof fetch)!;
    const e2 = (await c2("s", "u").catch((e: Error) => e)) as Error;
    expect(e2.message).toContain("timed out");
  });
});

describe("zero-token estimates", () => {
  it("replaces a 0 token estimate on a line with requests by a visible, inferred default", async () => {
    // Real case: the live model returned avgOutputTokens 0 for "5,000 long documents summarised overnight".
    const reply = JSON.stringify({
      lines: [
        { ...validLine, modelId: "anthropic/sonnet-5.6", requestsPerMonth: 5000, avgInputTokens: 20000, avgOutputTokens: 0, taskType: "summarisation", batchablePct: 100, inferred: ["avgOutputTokens"] },
      ],
    });
    const r = await runIntake("summarise 5,000 long docs overnight", "ip", { guard: allowAll(), llm: llmReturning(reply) });
    if (!r.ok) throw new Error("expected ok");
    expect(Number(r.lines[0].avgOutputTokens)).toBeGreaterThan(0);
    expect(r.lines[0].avgInputTokens).toBe("20000");
    expect(r.lines[0].inferred).toContain("avgOutputTokens");
  });

  it("marks the field inferred even when the model forgot to, and leaves a no-usage line alone", async () => {
    const forgot = JSON.stringify({ lines: [{ ...validLine, avgInputTokens: 0, inferred: [] }] });
    const r = await runIntake("x", "ip", { guard: allowAll(), llm: llmReturning(forgot) });
    if (!r.ok) throw new Error("expected ok");
    expect(r.lines[0].inferred).toContain("avgInputTokens");
    expect(Number(r.lines[0].avgInputTokens)).toBeGreaterThan(0);
    const none = JSON.stringify({ lines: [{ ...validLine, requestsPerMonth: 0, avgInputTokens: 0, avgOutputTokens: 0, inferred: ["requestsPerMonth"] }] });
    const r2 = await runIntake("x", "ip", { guard: allowAll(), llm: llmReturning(none) });
    if (!r2.ok) throw new Error("expected ok");
    expect(r2.lines[0].avgInputTokens).toBe("0");
  });
});
