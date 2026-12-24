import type { Placement } from "./placements";
export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq"
  | "together";

/** Quality tier. Placements and reasoning live in MODEL_TIERS.md. */
export type Tier = "flagship" | "mid" | "small";

export const TIER_RANK: Record<Tier, number> = { small: 1, mid: 2, flagship: 3 };

export interface ModelPrice {
  /** Stable id used in saved forms and reports. Never reuse an id for another model. */
  id: string;
  provider: ProviderId;
  name: string;
  tier: Tier;
  /** USD per 1M tokens, standard (non-batch) list price, prompts in the short-context band. */
  inputPer1M: number;
  outputPer1M: number;
  /** USD per 1M cached input tokens (cache hit / read). null = no caching price verified. */
  cacheReadPer1M: number | null;
  /**
   * USD per 1M tokens to write the cache. null = writing costs the normal input price
   * (OpenAI, Google, Mistral and DeepSeek do not charge a separate write fee).
   */
  cacheWritePer1M: number | null;
  /** Fraction taken off both input and output for batch jobs, e.g. 0.5. null = no verified batch API. */
  batchDiscount: number | null;
  /** Caveats shown in "How was this calculated?". */
  notes?: string;
}

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  pricingUrl: string;
  checkedOn: string;
}

export interface PricingRegistry {
  /** Sourced per-task tier placements. */
  placements: Placement[];
  /** Saved with every report so old results stay reproducible. */
  version: string;
  providers: ProviderInfo[];
  models: ModelPrice[];
}
