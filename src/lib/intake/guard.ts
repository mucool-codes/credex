/**
 * Abuse protection used before every LLM call. The real implementation (per-IP limiter and the
 * $5/day spend counter in the database) comes from the email-capture/limits work and must fail
 * closed: if the database is unreachable, calls are denied and intake falls back to the manual form.
 */
export interface IntakeGuard {
  checkRateLimit(scope: "intake" | "lead", ip: string): Promise<{ allowed: boolean; retryAfterSec?: number }>;
  /** Atomically reserve estimated spend against the daily cap. Denied when the cap would be exceeded. */
  reserveLlmSpend(estimatedUsd: number): Promise<{ allowed: boolean; reservationId?: string }>;
  settleLlmSpend(reservationId: string, actualUsd: number): Promise<void>;
}

/** Used until a real guard is wired in: deny everything, so the LLM is never reachable unprotected. */
export const denyAllGuard: IntakeGuard = {
  async checkRateLimit() {
    return { allowed: false };
  },
  async reserveLlmSpend() {
    return { allowed: false };
  },
  async settleLlmSpend() {},
};

export function getGuard(): IntakeGuard {
  return denyAllGuard;
}
