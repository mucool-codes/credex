import { calculateScenarios, type ScenarioName, type WorkloadLine, type WorkloadResult } from "@/lib/engine";

/** Adjustments a visitor can try on top of their own numbers. All zero means "as entered". */
export interface WhatIfInputs {
  /** Change in request volume, in percent. -50 halves traffic, 100 doubles it. */
  trafficPct: number;
  /** Change in average input and output tokens per request, in percent. */
  tokensPct: number;
  /** Percentage points added to every line's repeated-prefix share (what prompt caching can cover). */
  cachingPoints: number;
  /** Percentage points added to every line's share that can wait 24 hours (what batch can cover). */
  batchPoints: number;
}

export const NO_ADJUSTMENT: WhatIfInputs = { trafficPct: 0, tokensPct: 0, cachingPoints: 0, batchPoints: 0 };

export const SCENARIO_NAMES: ScenarioName[] = ["conservative", "expected", "optimistic"];

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const share = (base: number, points: number) => clamp(base + points / 100, 0, 1);

/** Pure data change on the user's lines. The cost maths stays in the engine. */
export function adjustLines(lines: WorkloadLine[], w: WhatIfInputs): WorkloadLine[] {
  const traffic = 1 + w.trafficPct / 100;
  const tokens = 1 + w.tokensPct / 100;
  return lines.map((l) => ({
    ...l,
    requestsPerMonth: clamp(l.requestsPerMonth * traffic, 0, 10_000_000_000),
    avgInputTokens: clamp(l.avgInputTokens * tokens, 0, 2_000_000),
    avgOutputTokens: clamp(l.avgOutputTokens * tokens, 0, 1_000_000),
    repeatedPrefixShare: share(l.repeatedPrefixShare, w.cachingPoints),
    batchableShare: share(l.batchableShare, w.batchPoints),
  }));
}

export interface WhatIfOutcome {
  /** The user's own numbers, unadjusted. */
  base: Record<ScenarioName, WorkloadResult>;
  /** The numbers after the sliders. */
  adjusted: Record<ScenarioName, WorkloadResult>;
}

/** Runs the existing deterministic engine twice. No network, no AI. */
export function runWhatIf(lines: WorkloadLine[], w: WhatIfInputs): WhatIfOutcome {
  return {
    base: calculateScenarios(lines),
    adjusted: calculateScenarios(adjustLines(lines, w)),
  };
}
