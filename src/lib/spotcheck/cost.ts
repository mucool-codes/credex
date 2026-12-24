import type { ModelPrice } from "@/lib/pricing/types";
import { CHARS_PER_TOKEN_FLOOR, PROMPT_OVERHEAD_TOKENS, SPOTCHECK_MAX_OUTPUT_TOKENS } from "./limits";

/**
 * Worst-case cost of one call, from the model's real list price in the registry:
 * every prompt character counted as half a token, plus the full output allowance.
 * Reserved against the $5/day cap before any call is made.
 */
export function estimateCallUsd(model: ModelPrice, promptChars: number): number {
  const inputTokens = Math.ceil(promptChars / CHARS_PER_TOKEN_FLOOR) + PROMPT_OVERHEAD_TOKENS;
  return (inputTokens * model.inputPer1M + SPOTCHECK_MAX_OUTPUT_TOKENS * model.outputPer1M) / 1_000_000;
}
