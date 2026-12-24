export type EmailStatus = "sent" | "failed" | "skipped";

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

interface ReportEmail {
  to: string;
  reportUrl: string | null;
  savingsAnnualLabel?: string;
}

export function buildReportEmail({ reportUrl, savingsAnnualLabel }: Omit<ReportEmail, "to">) {
  const link = reportUrl ?? siteUrl();
  const headline = savingsAnnualLabel
    ? `Your LLM cost report: ${savingsAnnualLabel} a year in possible savings`
    : "Your LLM cost report";
  const text = `${headline}\n\nOpen your report: ${link}\n\nPrices are list prices from provider pages and may change. Reply to this email if you would like to talk it through with Meterline.`;
  const html = `<p>${escapeHtml(headline)}</p><p><a href="${escapeHtml(link)}">Open your report</a></p><p style="color:#555;font-size:13px">Prices are list prices from provider pages and may change. Reply to this email if you would like to talk it through with Meterline.</p>`;
  return { subject: headline, text, html };
}

/**
 * Send the report email through Resend. Never throws: a failed or skipped send must not lose the lead.
 * Without a verified sending domain Resend only delivers to the account owner's address, so failures are expected
 * until a domain is verified.
 */
export async function sendReportEmail(args: ReportEmail): Promise<EmailStatus> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return "skipped";
  const { subject, text, html } = buildReportEmail(args);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [args.to], subject, text, html }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
