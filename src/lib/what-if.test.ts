import { describe, expect, it } from "vitest";
import { calculateWorkload, type WorkloadLine } from "@/lib/engine";
import { REGISTRY } from "@/lib/pricing/registry";
import { adjustLines, NO_ADJUSTMENT, runWhatIf } from "./what-if";

const modelId = REGISTRY.models[0].id;
const line: WorkloadLine = {
  id: "a",
  modelId,
  requestsPerMonth: 100_000,
  avgInputTokens: 1000,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0.4,
  batchableShare: 0.2,
};

describe("what-if sliders", () => {
  it("with no adjustment returns the same lines and the same numbers as the engine", () => {
    expect(adjustLines([line], NO_ADJUSTMENT)).toEqual([line]);
    const out = runWhatIf([line], NO_ADJUSTMENT);
    expect(out.adjusted.expected.currentMonthly).toBe(calculateWorkload([line]).currentMonthly);
    expect(out.adjusted.expected.savingsMonthly).toBe(out.base.expected.savingsMonthly);
  });

  it("doubling traffic doubles the current monthly cost", () => {
    const out = runWhatIf([line], { ...NO_ADJUSTMENT, trafficPct: 100 });
    expect(out.adjusted.expected.currentMonthly).toBeCloseTo(out.base.expected.currentMonthly * 2, 2);
  });

  it("keeps shares inside 0 to 1 and values inside engine limits, so the engine never throws", () => {
    const wild = { trafficPct: 100000, tokensPct: 100000, cachingPoints: 500, batchPoints: -500 };
    const adj = adjustLines([line], wild)[0];
    expect(adj.repeatedPrefixShare).toBe(1);
    expect(adj.batchableShare).toBe(0);
    expect(adj.requestsPerMonth).toBeLessThanOrEqual(10_000_000_000);
    expect(() => runWhatIf([line], wild)).not.toThrow();
  });

  it("scenarios stay ordered: conservative saves no more than expected, expected no more than optimistic", () => {
    const { adjusted } = runWhatIf([line], { ...NO_ADJUSTMENT, cachingPoints: 30 });
    expect(adjusted.conservative.savingsMonthly).toBeLessThanOrEqual(adjusted.expected.savingsMonthly);
    expect(adjusted.expected.savingsMonthly).toBeLessThanOrEqual(adjusted.optimistic.savingsMonthly);
  });
});
