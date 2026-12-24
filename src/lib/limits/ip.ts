import { createHash } from "node:crypto";

/** Client IP from the platform proxy headers. On Vercel these are set by the edge, not by the visitor. */
export function getClientIp(req: Request): string {
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return "unknown";
}

/** Rate-limit keys store a salted hash, never the raw IP. */
export function hashIp(ip: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? "meterline";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}
