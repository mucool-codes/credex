import { checkRateLimit, reserveLlmSpend, settleLlmSpend } from "@/lib/limits";

/**
 * Abuse protection used before every LLM call. Implemented in `@/lib/limits` (per-IP limiter and the
 * $5/day spend counter in the database); every function there fails closed, so a database outage
 * means denial and intake falls back to the manual form.
 */
export interface IntakeGuard {
  checkRateLimit(scope: "intake" | "lead", ip: string): Promise<{ allowed: boolean; retryAfterSec?: number; reason?: "limited" | "unavailable" }>;
  /** Atomically reserve estimated spend against the daily cap. Denied when the cap would be exceeded. */
  reserveLlmSpend(estimatedUsd: number): Promise<{ allowed: boolean; reservationId?: string }>;
  settleLlmSpend(reservationId: string, actualUsd: number): Promise<void>;
}

const realGuard: IntakeGuard = { checkRateLimit, reserveLlmSpend, settleLlmSpend };

export function getGuard(): IntakeGuard {
  return realGuard;
}
