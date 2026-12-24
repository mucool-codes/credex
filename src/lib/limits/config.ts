/** Abuse-protection settings. Every number here is documented in ARCHITECTURE.md. */

/** Hard daily ceiling on LLM spend in USD, shared by every visitor. CLAUDE.md allows at most $5/day. */
export const MAX_DAILY_CAP_USD = 5;

export function dailyCapUsd(): number {
  const raw = Number(process.env.LLM_DAILY_CAP_USD);
  // The env var can only lower the cap, never raise it above the project's $5 ceiling.
  if (Number.isFinite(raw) && raw > 0) return Math.min(raw, MAX_DAILY_CAP_USD);
  return MAX_DAILY_CAP_USD;
}

export type RateScope = "intake" | "lead" | "report" | "admin";

/** Per-IP fixed windows. */
export const RATE_LIMITS: Record<RateScope, { max: number; windowSeconds: number }> = {
  /** 20 so a reviewer can try several examples. The $5/day spend cap, not this, is what bounds cost. */
  intake: { max: 20, windowSeconds: 3600 },
  lead: { max: 5, windowSeconds: 3600 },
  report: { max: 20, windowSeconds: 3600 },
  /** Admin login attempts. Low on purpose: only the owner ever signs in. */
  admin: { max: 10, windowSeconds: 3600 },
};

export const MICRO = 1_000_000;
export const usdToMicro = (usd: number): number => Math.ceil(usd * MICRO);
