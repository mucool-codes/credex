import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/limits";
import { leadSchema } from "@/lib/leads/schema";
import { sendReportEmail, siteUrl } from "@/lib/server/email";
import { insertRow, supabaseConfigured, updateRows } from "@/lib/server/supabase";

const MAX_BODY_BYTES = 4_000;

export async function POST(req: Request) {
  const rate = await checkRateLimit("lead", getClientIp(req));
  if (!rate.allowed && rate.reason === "unavailable") {
    return NextResponse.json({ ok: false, error: "Saving is temporarily unavailable. Your report is still on this page." }, { status: 503 });
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Please try again a little later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec ?? 60) } },
    );
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "That request is too large." }, { status: 413 });
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const parsed = leadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }
  const lead = parsed.data;

  // Honeypot: bots fill the hidden field. Pretend success and store nothing.
  if (lead.website) return NextResponse.json({ ok: true, emailStatus: "skipped" });

  if (!supabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Saving is temporarily unavailable. Your report is still on this page." },
      { status: 503 },
    );
  }

  let id: string;
  try {
    const row = await insertRow<{ id: string }>("leads", {
      email: lead.email,
      company: lead.company ?? null,
      role: lead.role ?? null,
      spend_band: lead.spendBand ?? null,
      report_id: lead.reportId ?? null,
      wants_price_alerts: lead.wantsPriceAlerts ?? false,
    });
    id = row.id;
  } catch {
    return NextResponse.json(
      { ok: false, error: "We could not save that just now. Please try again in a minute." },
      { status: 502 },
    );
  }

  const emailStatus = await sendReportEmail({
    to: lead.email,
    reportUrl: lead.reportId ? `${siteUrl()}/r/${lead.reportId}` : null,
  });
  try {
    await updateRows("leads", `id=eq.${id}`, { email_status: emailStatus });
  } catch {
    // The lead is already saved; the status is only bookkeeping.
  }

  return NextResponse.json({ ok: true, emailStatus });
}
