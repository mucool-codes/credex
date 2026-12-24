import type { Tier } from "@/lib/pricing/types";
import type { TaskType } from "./schema";

/**
 * Every number the engine assumes, in one place. Each one is shown to the user in
 * "How was this calculated?" and justified in MODEL_TIERS.md / ARCHITECTURE.md.
 */
export const ASSUMPTIONS = {
  /** Of the repeated-prefix tokens, the share served from cache. The rest pay the cache write (or normal input) price. */
  cacheHitRate: 0.9,
  /** Committed capacity: flat discount off list, per the brief. */
  committedDiscount: 0.2,
  /** Committed capacity only makes sense for steady, material spend. Below this per-line monthly spend we do not suggest it. */
  committedMinMonthlySpend: 1000,
  /** Committed discount is applied to interactive traffic only: batch traffic is already discounted and not capacity-bound. */
  /** A model switch must save at least this share, or we recommend staying (migration risk is not free). */
  minSwitchSaving: 0.1,
  /** Upper bound for routed traffic share even under optimistic scaling. */
  maxRoutingShare: 0.8,
} as const;

/** Share of requests assumed simple enough for a cheaper tier (used by routing only). */
export const ROUTING_SHARE: Record<TaskType, number> = {
  chat: 0.4, // greetings, FAQs and short follow-ups dominate most chat traffic
  classification_extraction: 0.5, // most items are unambiguous; only edge cases need the big model
  summarisation: 0.3,
  code_generation: 0.2, // autocomplete-style edits are simple, but most requests are not
  rag_qa: 0.3, // the retrieved context does most of the work for simple lookups
  agentic: 0.2, // multi-step plans compound errors, so route conservatively
};

/**
 * Lowest tier we consider acceptable per task type and quality requirement.
 * "frontier" never goes below the line's current tier. Placement rationale: MODEL_TIERS.md.
 */
export const TASK_FLOOR: Record<TaskType, { good_enough: Tier; cheapest: Tier }> = {
  chat: { good_enough: "mid", cheapest: "small" },
  classification_extraction: { good_enough: "small", cheapest: "small" },
  summarisation: { good_enough: "small", cheapest: "small" },
  code_generation: { good_enough: "mid", cheapest: "mid" },
  rag_qa: { good_enough: "mid", cheapest: "small" },
  agentic: { good_enough: "mid", cheapest: "mid" },
};
