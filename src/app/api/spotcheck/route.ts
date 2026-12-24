import { NextResponse } from "next/server";
import { getGuard } from "@/lib/intake/guard";
import { getClientIp } from "@/lib/limits";
import { createAsk } from "@/lib/spotcheck/call";
import { MAX_SPOTCHECK_BODY_BYTES } from "@/lib/spotcheck/limits";
import { runSpotcheck } from "@/lib/spotcheck/run";

/** Live spot-check. The prompt is sent to the model providers and is not stored or logged. */
export async function POST(req: Request) {
  const raw = await req.text().catch(() => "");
  if (raw.length > MAX_SPOTCHECK_BODY_BYTES) {
    return NextResponse.json({ ok: false, reason: "too_long", message: "That prompt is too long for the spot-check. Please shorten it." }, { status: 413 });
  }
  let body: { prompt?: unknown; currentModelId?: unknown; recommendedModelId?: unknown } = {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object") body = parsed as typeof body;
  } catch {
    // Falls through to the "invalid" answer.
  }
  const result = await runSpotcheck(body as { prompt: unknown; currentModelId: unknown; recommendedModelId: unknown }, getClientIp(req), {
    guard: getGuard(),
    ask: createAsk({ OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY }),
  });
  if (result.ok) return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  const status = result.reason === "rate_limited" ? 429 : result.reason === "too_long" ? 413 : result.reason === "invalid" || result.reason === "same_model" ? 400 : 200;
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (result.retryAfterSec) headers["Retry-After"] = String(result.retryAfterSec);
  return NextResponse.json(result, { status, headers });
}
