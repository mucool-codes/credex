import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, reserveLlmSpend, settleLlmSpend } from "./index";
import { RATE_LIMITS } from "./config";
import { MemoryStore, setLimitStore, type LimitStore } from "./store";

const brokenStore: LimitStore = {
  hit: async () => {
    throw new Error("db down");
  },
  reserve: async () => {
    throw new Error("db down");
  },
  adjust: async () => {
    throw new Error("db down");
  },
};

beforeEach(() => {
  delete process.env.LLM_DAILY_CAP_USD;
  setLimitStore(new MemoryStore());
});
afterEach(() => setLimitStore(null));

describe("per-IP rate limit", () => {
  it("allows up to the limit, then blocks with a retry hint", async () => {
    for (let i = 0; i < RATE_LIMITS.intake.max; i++) expect((await checkRateLimit("intake", "1.2.3.4")).allowed).toBe(true);
    const blocked = await checkRateLimit("intake", "1.2.3.4");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("counts each IP and each scope separately", async () => {
    for (let i = 0; i < RATE_LIMITS.intake.max; i++) await checkRateLimit("intake", "1.1.1.1");
    expect((await checkRateLimit("intake", "2.2.2.2")).allowed).toBe(true);
    expect((await checkRateLimit("lead", "1.1.1.1")).allowed).toBe(true);
  });

  it("fails closed when the store errors", async () => {
    setLimitStore(brokenStore);
    const r = await checkRateLimit("lead", "1.2.3.4");
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe("unavailable"); // not "limited": callers show an outage message, not "too many requests"
  });
});

describe("daily LLM spend cap", () => {
  it("never lets parallel reservations exceed $5", async () => {
    const results = await Promise.all(Array.from({ length: 40 }, () => reserveLlmSpend(0.4)));
    const granted = results.filter((r) => r.allowed).length;
    expect(granted).toBe(12); // 12 x $0.40 = $4.80; the 13th would reach $5.20
  });

  it("refuses a single reservation above the cap", async () => {
    expect((await reserveLlmSpend(5.01)).allowed).toBe(false);
  });

  it("an env value cannot raise the cap above $5", async () => {
    process.env.LLM_DAILY_CAP_USD = "100";
    expect((await reserveLlmSpend(5.5)).allowed).toBe(false);
    expect((await reserveLlmSpend(5)).allowed).toBe(true);
  });

  it("settling frees unused budget and charges overruns", async () => {
    const a = await reserveLlmSpend(4);
    expect((await reserveLlmSpend(2)).allowed).toBe(false);
    await settleLlmSpend(a.reservationId!, 1); // real cost was only $1
    expect((await reserveLlmSpend(2)).allowed).toBe(true); // $1 + $2 fits
    const b = await reserveLlmSpend(1);
    await settleLlmSpend(b.reservationId!, 3); // overrun: now at $6 of recorded spend
    expect((await reserveLlmSpend(0.01)).allowed).toBe(false);
  });

  it("fails closed when the store errors or the amount is invalid", async () => {
    expect((await reserveLlmSpend(Number.NaN)).allowed).toBe(false);
    setLimitStore(brokenStore);
    expect((await reserveLlmSpend(0.01)).allowed).toBe(false);
  });
});
