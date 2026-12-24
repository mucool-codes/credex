import { NextResponse } from "next/server";
import { calculateWorkload, workloadSchema } from "@/lib/engine";
import { checkRateLimit, getClientIp } from "@/lib/limits";
import { stripNames } from "@/lib/by-name";
import { newReportId } from "@/lib/reports";
import { insertRow, supabaseConfigured } from "@/lib/server/supabase";

const MAX_BODY_BYTES = 60_000;

/**
 * Create a public report. The client sends only the workload lines; the server recomputes the result with the
 * deterministic engine, so a visitor cannot publish made-up savings under our name.
 */
export async function POST(req: Request) {
  const rate = await checkRateLimit("report", getClientIp(req));
  if (!rate.allowed && rate.reason === "unavailable") {
    return NextResponse.json({ ok: false, error: "Sharing is temporarily unavailable. Your results are still on this page." }, { status: 503 });
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many reports created. Please try again a little later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec ?? 60) } },
    );
  }
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ ok: false, error: "That request is too large." }, { status: 413 });

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const parsed = workloadSchema.safeParse((json as { lines?: unknown } | null)?.lines);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Those workload lines are not valid." }, { status: 400 });
  // Client or workflow names are private to the person who typed them: never stored with a shareable report.
  const lines = stripNames(parsed.data);

  if (!supabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Sharing is temporarily unavailable." }, { status: 503 });
  }

  let result;
  try {
    result = calculateWorkload(lines);
  } catch {
    // For example an unknown model id: reject instead of crashing.
    return NextResponse.json({ ok: false, error: "Those workload lines are not valid." }, { status: 400 });
  }
  const id = newReportId();
  try {
    await insertRow("reports", { id, workload: lines, result, pricing_version: result.pricingVersion });
  } catch {
    return NextResponse.json({ ok: false, error: "We could not create the link just now. Please try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, id });
}
