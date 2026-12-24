import { rpc, supabaseConfigured } from "@/lib/server/supabase";

/** Storage behind the limiter and the spend cap. Supabase in production, memory for local dev and tests. */
export interface LimitStore {
  hit(key: string, windowSeconds: number, max: number): Promise<{ allowed: boolean; retryAfterSec: number }>;
  reserve(microUsd: number, capMicroUsd: number): Promise<boolean>;
  adjust(deltaMicroUsd: number): Promise<void>;
}

export class SupabaseStore implements LimitStore {
  async hit(key: string, windowSeconds: number, max: number) {
    const rows = await rpc<{ allowed: boolean; retry_after: number }[]>("hit_rate_limit", {
      p_key: key,
      p_window_seconds: windowSeconds,
      p_max: max,
    });
    const row = rows[0];
    if (!row) throw new Error("hit_rate_limit returned no row");
    return { allowed: row.allowed, retryAfterSec: row.retry_after };
  }
  async reserve(microUsd: number, capMicroUsd: number) {
    const ok = await rpc<boolean>("reserve_llm_spend", { p_micro_usd: microUsd, p_cap_micro_usd: capMicroUsd });
    return ok === true;
  }
  async adjust(deltaMicroUsd: number) {
    await rpc("adjust_llm_spend", { p_delta_micro_usd: deltaMicroUsd });
  }
}

/** Single-process store. Fine for local dev and tests; not shared across serverless instances. */
export class MemoryStore implements LimitStore {
  private hits = new Map<string, number>();
  private spendByDay = new Map<string, number>();
  constructor(private now: () => number = Date.now) {}

  private day() {
    return new Date(this.now()).toISOString().slice(0, 10);
  }
  async hit(key: string, windowSeconds: number, max: number) {
    const nowSec = Math.floor(this.now() / 1000);
    const start = Math.floor(nowSec / windowSeconds) * windowSeconds;
    const k = `${key}:${start}`;
    const count = (this.hits.get(k) ?? 0) + 1;
    this.hits.set(k, count);
    return { allowed: count <= max, retryAfterSec: Math.max(1, start + windowSeconds - nowSec) };
  }
  async reserve(microUsd: number, capMicroUsd: number) {
    // No await between read and write, so this is atomic on a single event loop.
    const spent = this.spendByDay.get(this.day()) ?? 0;
    if (microUsd < 0 || spent + microUsd > capMicroUsd) return false;
    this.spendByDay.set(this.day(), spent + microUsd);
    return true;
  }
  async adjust(deltaMicroUsd: number) {
    const spent = this.spendByDay.get(this.day()) ?? 0;
    this.spendByDay.set(this.day(), Math.max(0, spent + deltaMicroUsd));
  }
}

let override: LimitStore | null = null;
let memory: MemoryStore | null = null;

/** For tests. */
export function setLimitStore(store: LimitStore | null) {
  override = store;
}

/**
 * Production never falls back to memory: without a database the limiter has nothing shared to count in,
 * so callers get null and must fail closed.
 */
export function getLimitStore(): LimitStore | null {
  if (override) return override;
  if (supabaseConfigured()) return new SupabaseStore();
  if (process.env.NODE_ENV !== "production") return (memory ??= new MemoryStore());
  return null;
}
