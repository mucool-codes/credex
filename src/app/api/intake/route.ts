import { NextResponse } from "next/server";
import { getGuard } from "@/lib/intake/guard";
import { MAX_BODY_BYTES } from "@/lib/intake/limits";
import { createOpenRouterCall } from "@/lib/intake/llm";
import { runIntake } from "@/lib/intake/run";

export const runtime = "nodejs";

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip") || "unknown";
}

/** Plain-English intake. Always answers with JSON; failures carry a message the UI shows above the manual form. */
export async function POST(req: Request) {
  const raw = await req.text().catch(() => "");
  let text: unknown;
  if (raw.length > MAX_BODY_BYTES) {
    text = "x".repeat(1e6); // oversize body: let runIntake report too_long
  } else {
    try {
      text = (JSON.parse(raw) as { text?: unknown }).text;
    } catch {
      text = undefined;
    }
  }
  const result = await runIntake(text, clientIp(req), {
    guard: getGuard(),
    llm: createOpenRouterCall({ OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY, OPENROUTER_MODEL: process.env.OPENROUTER_MODEL }),
  });
  if (result.ok) return NextResponse.json(result);
  const status = result.reason === "rate_limited" ? 429 : result.reason === "too_long" ? 413 : 200;
  const headers: Record<string, string> = {};
  if (result.retryAfterSec) headers["Retry-After"] = String(result.retryAfterSec);
  return NextResponse.json({ ...result, fallback: true }, { status, headers });
}
