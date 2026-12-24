import { randomBytes } from "node:crypto";
import { dailyCapUsd, RATE_LIMITS, usdToMicro, type RateScope } from "./config";
import { hashIp } from "./ip";
import { getLimitStore } from "./store";

export { getClientIp } from "./ip";
export { dailyCapUsd, MAX_DAILY_CAP_USD } from "./config";
export type { RateScope } from "./config";

/**
 * Per-IP rate limit. Fails closed: if the store is missing or errors, the request is not allowed.
 */
export async function checkRateLimit(
  scope: RateScope,
  ip: string,
): Promise<{ allowed: boolean; retryAfterSec?: number; reason?: "limited" | "unavailable" }> {
  const store = getLimitStore();
  if (!store) return { allowed: false, retryAfterSec: 60, reason: "unavailable" };
  const { max, windowSeconds } = RATE_LIMITS[scope];
  try {
    const r = await store.hit(`${scope}:${hashIp(ip)}`, windowSeconds, max);
    return r.allowed ? { allowed: true } : { allowed: false, retryAfterSec: r.retryAfterSec, reason: "limited" };
  } catch {
    // The database failed: still fail closed, but say so, because the visitor did nothing wrong.
    return { allowed: false, retryAfterSec: 60, reason: "unavailable" };
  }
}

const RESERVATION = /^r_(\d+)_[0-9a-f]+$/;

/**
 * Reserve estimated LLM spend against today's cap, atomically in the database.
 * Call before the LLM request; call settleLlmSpend afterwards. Fails closed.
 */
export async function reserveLlmSpend(
  estimatedUsd: number,
): Promise<{ allowed: boolean; reservationId?: string }> {
  const store = getLimitStore();
  if (!store || !Number.isFinite(estimatedUsd) || estimatedUsd < 0) return { allowed: false };
  const micro = usdToMicro(estimatedUsd);
  try {
    const ok = await store.reserve(micro, usdToMicro(dailyCapUsd()));
    if (!ok) return { allowed: false };
    return { allowed: true, reservationId: `r_${micro}_${randomBytes(6).toString("hex")}` };
  } catch {
    return { allowed: false };
  }
}

/**
 * Replace the reservation with the real cost. Pass 0 if the call failed before spending anything.
 * Never throws: a failed settle leaves the reservation in place, which only errs on the safe side.
 */
export async function settleLlmSpend(reservationId: string, actualUsd: number): Promise<void> {
  const store = getLimitStore();
  const m = RESERVATION.exec(reservationId);
  if (!store || !m || !Number.isFinite(actualUsd) || actualUsd < 0) return;
  const delta = usdToMicro(actualUsd) - Number(m[1]);
  if (delta === 0) return;
  try {
    await store.adjust(delta);
  } catch {
    // Keep the reservation: over-counting spend is the safe direction.
  }
}
