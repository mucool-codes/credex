import type { Tier } from "@/lib/pricing/types";

export type LeverId = "downgrade" | "routing" | "caching" | "batch" | "committed";

/** Fixed application order. Each lever is measured on what the previous ones left. */
export const LEVER_ORDER: LeverId[] = ["downgrade", "routing", "caching", "batch", "committed"];

export interface LeverContribution {
  lever: LeverId;
  /** Monthly USD saved by this lever, after the earlier levers were applied. Never negative. */
  monthlySavings: number;
  /** Plain-English explanation including the assumption used. */
  explanation: string;
}

export interface ModelOption {
  modelId: string;
  name: string;
  tier: Tier;
  /** Monthly cost on this model with caching and batch applied (no committed capacity, no routing). */
  monthlyCost: number;
  tradeoff: string;
}

export interface AuditStep {
  lever: LeverId | "baseline";
  formula: string;
  monthlyBefore: number;
  monthlyAfter: number;
}

export type Verdict = "switch" | "optimise_in_place" | "already_efficient";

export interface LineResult {
  lineId: string;
  currentModelId: string;
  recommendedModelId: string;
  currentMonthly: number;
  optimisedMonthly: number;
  savingsMonthly: number;
  levers: LeverContribution[];
  routing: { modelId: string; share: number; reason: string } | null;
  options: ModelOption[];
  verdict: Verdict;
  /** One sentence for the results page. */
  reason: string;
  audit: AuditStep[];
}

export interface WorkloadResult {
  pricingVersion: string;
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  savingsMonthly: number;
  savingsAnnual: number;
  leverTotals: Record<LeverId, number>;
  /** under_50: say so honestly. surface_meterline: savings above $1,000/month. */
  messaging: "under_50" | "standard" | "surface_meterline";
  assumptions: string[];
}
