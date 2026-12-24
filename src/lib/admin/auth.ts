import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "admin_session";
export const ADMIN_SESSION_SECONDS = 8 * 3600;
export const MIN_SECRET_LENGTH = 16;

/**
 * The dashboard shows lead emails, so it is denied by default: with no ADMIN_DASHBOARD_SECRET
 * (or a short one) it does not exist. There is no fallback password.
 */
export function adminSecret(env: Record<string, string | undefined> = process.env): string | null {
  const s = env.ADMIN_DASHBOARD_SECRET?.trim();
  return s && s.length >= MIN_SECRET_LENGTH ? s : null;
}

/** The cookie holds an HMAC of a fixed label, never the secret itself. */
export function sessionToken(secret: string): string {
  return createHmac("sha256", secret).update("admin-session-v1").digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function passwordMatches(input: unknown, secret: string | null): boolean {
  return secret !== null && typeof input === "string" && input.length <= 256 && safeEqual(sessionToken(input), sessionToken(secret));
}

export function sessionValid(cookie: string | undefined, secret: string | null): boolean {
  return secret !== null && typeof cookie === "string" && safeEqual(cookie, sessionToken(secret));
}
