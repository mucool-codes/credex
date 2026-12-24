import { NextResponse } from "next/server";
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, adminSecret, passwordMatches, sessionToken } from "@/lib/admin/auth";
import { checkRateLimit, getClientIp } from "@/lib/limits";

/** Admin sign-in. Disabled (404) when the secret is not configured; rate limited per IP. */
export async function POST(req: Request) {
  const secret = adminSecret();
  if (!secret) return new NextResponse(null, { status: 404 });
  const limit = await checkRateLimit("admin", getClientIp(req));
  if (!limit.allowed) return new NextResponse("Too many attempts. Try again later.", { status: 429, headers: { "Retry-After": String(limit.retryAfterSec ?? 60) } });
  const form = await req.formData().catch(() => null);
  const ok = passwordMatches(form?.get("password"), secret);
  const url = new URL(ok ? "/admin" : "/admin?error=1", req.url);
  const res = NextResponse.redirect(url, 303);
  if (ok) {
    res.cookies.set(ADMIN_COOKIE, sessionToken(secret), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/admin",
      maxAge: ADMIN_SESSION_SECONDS,
    });
  }
  return res;
}
