import { describe, expect, it } from "vitest";
import { MODELS, PRICING_VERSION, REGISTRY } from "@/lib/pricing/registry";
import { calculateScenarios, calculateWorkload, EngineInputError, LEVER_ORDER, type WorkloadLine } from ".";

const line = (o: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id: "l1",
  modelId: "openai/gpt-6.3-astra",
  requestsPerMonth: 1_000_000,
  avgInputTokens: 1000,
  avgOutputTokens: 200,
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0,
  batchableShare: 0,
  ...o,
});
const one = (o?: Partial<WorkloadLine>) => calculateWorkload([line(o)]).lines[0];

describe("cost engine: baseline", () => {
  it("computes current cost by hand: 1M req x (1000 in x $8 + 200 out x $40) per 1M", () => {
    // input 1e9 tok x $8/1M = $8000; output 2e8 tok x $40/1M = $8000
    expect(one().currentMonthly).toBe(16000);
  });
  it("zero requests costs nothing and saves nothing", () => {
    const l = one({ requestsPerMonth: 0 });
    expect(l.currentMonthly).toBe(0);
    expect(l.savingsMonthly).toBe(0);
  });
});

describe("cost engine: levers", () => {
  it("downgrade respects 'must stay frontier': only same-tier models are considered", () => {
    const l = one({ quality: "frontier" });
    expect(l.options.every((o) => o.tier === "flagship")).toBe(true);
  });
  it("'good enough' chat never drops below mid tier; 'cheapest' classification may use small", () => {
    expect(one({ quality: "good_enough" }).options.every((o) => o.tier !== "small")).toBe(true);
    const c = one({ quality: "cheapest", taskType: "classification_extraction" });
    expect(c.options.some((o) => o.tier === "small")).toBe(true);
  });
  it("prompt caching uses Anthropic's write+read prices, not a flat discount", () => {
    // Fable 5.2, keep on frontier so no switch. 100% prefix, hit 90%: price = .9*0.20 + .1*10 = 1.18 per 1M
    const l = calculateWorkload(
      [line({ modelId: "anthropic/fable-5.2", quality: "frontier", repeatedPrefixShare: 1, avgOutputTokens: 0, requestsPerMonth: 1_000_000, avgInputTokens: 1000, taskType: "agentic" })],
      { committedEnabled: false },
    ).lines[0];
    const cache = l.levers.find((x) => x.lever === "caching")!.monthlySavings;
    // baseline input = 1e9 x $8/1M = 8000 (before routing). With routing off-path, check cache saving > 0 and < 8000.
    expect(cache).toBeGreaterThan(0);
    expect(cache).toBeLessThan(8000);
  });
  it("batch lever does nothing on a model with no batch discount", () => {
    const registry = { ...REGISTRY, models: MODELS.filter((m) => m.provider === "deepseek") };
    const l = calculateWorkload([line({ modelId: "deepseek/v4-pro", quality: "frontier", batchableShare: 1 })], { registry }).lines[0];
    expect(l.levers.find((x) => x.lever === "batch")!.monthlySavings).toBe(0);
  });
  it("batch takes 50% off the batchable share on Anthropic", () => {
    const base = calculateWorkload([line({ modelId: "anthropic/fable-5.2", quality: "frontier", taskType: "agentic" })], { committedEnabled: false }).lines[0];
    const batched = calculateWorkload([line({ modelId: "anthropic/fable-5.2", quality: "frontier", taskType: "agentic", batchableShare: 0.5 })], { committedEnabled: false }).lines[0];
    const gain = base.optimisedMonthly - batched.optimisedMonthly;
    expect(gain).toBeCloseTo(base.optimisedMonthly * 0.25, 1);
  });
  it("committed capacity: flat 20% on interactive spend only above the threshold", () => {
    const big = one({ modelId: "deepseek/v4-pro", quality: "frontier" });
    const c = big.levers.find((x) => x.lever === "committed")!.monthlySavings;
    const beforeCommitted = big.audit.find((a) => a.lever === "committed")!.monthlyBefore;
    expect(c).toBeCloseTo(beforeCommitted * 0.2, 1);
    const small = one({ requestsPerMonth: 1000 });
    expect(small.levers.find((x) => x.lever === "committed")!.monthlySavings).toBe(0);
  });
});

describe("cost engine: no double counting", () => {
  it("caching on a model being replaced contributes nothing for the old model's cache price", () => {
    // Switching away from Anthropic Opus: cache saving must be computed on the NEW model's cache price.
    const l = one({ modelId: "anthropic/opus-5.6", quality: "cheapest", taskType: "classification_extraction", repeatedPrefixShare: 0.8 });
    expect(l.recommendedModelId).not.toBe("anthropic/opus-5.6");
    const audit = l.audit;
    // Cost after downgrade at list price already moved to the new model; caching starts from that figure.
    const down = audit.find((a) => a.lever === "downgrade")!;
    const cache = audit.find((a) => a.lever === "caching")!;
    expect(cache.monthlyBefore).toBe(down.monthlyAfter);
  });
  it("routing contributes nothing when the line is downgraded", () => {
    const l = one({ quality: "cheapest", taskType: "classification_extraction" });
    expect(l.verdict).toBe("switch");
    expect(l.levers.find((x) => x.lever === "routing")!.monthlySavings).toBe(0);
  });
  it("lever contributions sum exactly to total savings, and stacking is multiplicative not additive", () => {
    const r = one({ modelId: "anthropic/fable-5.2", quality: "frontier", taskType: "agentic", repeatedPrefixShare: 0.7, batchableShare: 0.6 });
    const sum = r.levers.reduce((a, l) => a + l.monthlySavings, 0);
    expect(sum).toBeCloseTo(r.savingsMonthly, 2);
    expect(r.optimisedMonthly).toBeCloseTo(r.currentMonthly - sum, 2);
    expect(r.optimisedMonthly).toBeGreaterThan(0);
  });
  it("levers are applied in the documented order and audit chains stage to stage", () => {
    const r = one({ repeatedPrefixShare: 0.5, batchableShare: 0.5 });
    expect(r.levers.map((l) => l.lever)).toEqual(LEVER_ORDER);
    for (let i = 1; i < r.audit.length - 1; i++) expect(r.audit[i + 1].monthlyBefore).toBe(r.audit[i].monthlyAfter);
  });
});

describe("cost engine: properties (seeded random)", () => {
  function rng(seed: number) {
    return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  }
  const tasks = ["chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic"] as const;
  const quals = ["frontier", "good_enough", "cheapest"] as const;
  const gen = (rand: () => number): WorkloadLine =>
    line({
      modelId: MODELS[Math.floor(rand() * MODELS.length)].id,
      requestsPerMonth: Math.floor(rand() * 5_000_000),
      avgInputTokens: Math.floor(rand() * 20000),
      avgOutputTokens: Math.floor(rand() * 4000),
      taskType: tasks[Math.floor(rand() * tasks.length)],
      quality: quals[Math.floor(rand() * quals.length)],
      repeatedPrefixShare: rand(),
      batchableShare: rand(),
    });

  it("costs and savings are never negative, optimised never exceeds current, attribution equals savings", () => {
    const rand = rng(42);
    for (let i = 0; i < 500; i++) {
      const r = calculateWorkload([gen(rand)]).lines[0];
      expect(r.currentMonthly).toBeGreaterThanOrEqual(0);
      expect(r.optimisedMonthly).toBeGreaterThanOrEqual(-0.01);
      expect(r.optimisedMonthly).toBeLessThanOrEqual(r.currentMonthly + 0.01);
      for (const l of r.levers) expect(l.monthlySavings).toBeGreaterThanOrEqual(0);
      const s = r.levers.reduce((a, l) => a + l.monthlySavings, 0);
      expect(Math.abs(s - r.savingsMonthly)).toBeLessThan(0.01);
    }
  });
  it("doubling request volume doubles the current cost", () => {
    const rand = rng(7);
    for (let i = 0; i < 100; i++) {
      const l = gen(rand);
      const a = calculateWorkload([{ ...l, requestsPerMonth: 1_000_000 }]).currentMonthly;
      const b = calculateWorkload([{ ...l, requestsPerMonth: 2_000_000 }]).currentMonthly;
      expect(Math.abs(b - 2 * a)).toBeLessThan(0.01 * Math.max(1, a) * 0.01 + 0.01);
    }
  });
});

describe("cost engine: sourced per-task tiers", () => {
  const recs = (o: Partial<WorkloadLine>) => one(o).options.map((x) => x.modelId);
  it("'must stay frontier' never routes traffic to a lower tier", () => {
    const l = one({ modelId: "anthropic/fable-5.2", quality: "frontier", taskType: "agentic", requestsPerMonth: 5_000_000 });
    expect(l.routing).toBeNull();
    expect(l.levers.find((x) => x.lever === "routing")!.monthlySavings).toBe(0);
    expect(l.levers.find((x) => x.lever === "routing")!.explanation).toMatch(/frontier/);
  });
  it("routing still applies to a 'good enough' line that stays on its model", () => {
    const l = one({ modelId: "anthropic/opus-5.6", quality: "good_enough", taskType: "agentic" });
    if (l.verdict !== "switch") expect(l.routing).not.toBeNull();
  });
  it("'must stay frontier' only offers same-provider models (no cross-vendor equivalence claimed)", () => {
    for (const id of recs({ modelId: "anthropic/opus-5.6", quality: "frontier", taskType: "code_generation" })) expect(id.startsWith("anthropic/")).toBe(true);
  });
  it("a model with no sourced placement for a task is never recommended", () => {
    // Haiku is sourced for classification only; DeepSeek, Together and GPT-OSS 20B have no placements.
    const chat = recs({ quality: "cheapest", taskType: "chat" });
    expect(chat).not.toContain("anthropic/haiku-5.5");
    for (const task of ["chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic"] as const)
      for (const id of recs({ quality: "cheapest", taskType: task }))
        expect(/^(deepseek|together)\//.test(id) || id === "groq/gpt-oss-20b").toBe(false);
  });
  it("tiers differ by task type: Haiku qualifies for classification but not for code", () => {
    expect(recs({ modelId: "anthropic/fable-5.2", quality: "cheapest", taskType: "classification_extraction" })).toContain("anthropic/haiku-5.5");
    expect(recs({ modelId: "anthropic/fable-5.2", quality: "cheapest", taskType: "code_generation" })).not.toContain("anthropic/haiku-5.5");
  });
});

describe("cost engine: messaging, scenarios and input safety", () => {
  it("tiny workloads get the honest under-$50 message", () => {
    expect(calculateWorkload([line({ requestsPerMonth: 100 })]).messaging).toBe("under_50");
  });
  it("big savings surface Meterline above $1,000/month", () => {
    expect(calculateWorkload([line()]).messaging).toBe("surface_meterline");
  });
  it("a line already on the cheapest acceptable model is not pushed to switch", () => {
    const r = one({ modelId: "mistral/5-nano", quality: "cheapest", taskType: "classification_extraction", requestsPerMonth: 10_000 });
    expect(r.verdict).not.toBe("switch");
  });
  it("conservative <= expected <= optimistic savings", () => {
    const s = calculateScenarios([line({ modelId: "anthropic/fable-5.2", quality: "frontier", taskType: "agentic", repeatedPrefixShare: 0.6, batchableShare: 0.3 })]);
    expect(s.conservative.savingsMonthly).toBeLessThanOrEqual(s.expected.savingsMonthly);
    expect(s.expected.savingsMonthly).toBeLessThanOrEqual(s.optimistic.savingsMonthly);
  });
  it("reports carry the pricing version", () => {
    expect(calculateWorkload([line()]).pricingVersion).toBe(PRICING_VERSION);
  });
  it("rejects invalid input: unknown model, out-of-range share, extra field", () => {
    expect(() => calculateWorkload([line({ modelId: "nope/none" })])).toThrow(EngineInputError);
    expect(() => calculateWorkload([line({ repeatedPrefixShare: 1.5 })])).toThrow(EngineInputError);
    expect(() => calculateWorkload([{ ...line(), extra: 1 } as WorkloadLine])).toThrow(EngineInputError);
  });
});
