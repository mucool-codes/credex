"use client";

import { useState } from "react";
import { PARENT_NAME } from "@/lib/brand";
import { LEAD_LIMITS, SPEND_BANDS, SPEND_BAND_LABELS } from "@/lib/leads/schema";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done"; emailStatus: "sent" | "failed" | "skipped" }
  | { kind: "error"; message: string };

const field =
  "mt-1 block h-10 w-full rounded-md border border-neutral-400 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

/**
 * Asked only after results are shown. Email is required; company, role and spend band are optional.
 * `getReportId` lets the parent create the shareable report lazily so the email can link to it.
 * `reportId` is for server-rendered pages that already know the id (a function cannot cross the
 * server/client boundary, so the public report page passes the id itself).
 */
export function LeadForm({ getReportId, reportId: knownReportId }: { getReportId?: () => Promise<string | null>; reportId?: string }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setStatus({ kind: "sending" });
    try {
      const reportId = knownReportId ?? (getReportId ? await getReportId() : null);
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? ""),
          company: String(form.get("company") ?? ""),
          role: String(form.get("role") ?? ""),
          spendBand: form.get("spendBand") || undefined,
          wantsPriceAlerts: form.get("alerts") === "on",
          website: String(form.get("website") ?? ""),
          ...(reportId ? { reportId } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; emailStatus?: "sent" | "failed" | "skipped" } | null;
      if (res.ok && data?.ok) setStatus({ kind: "done", emailStatus: data.emailStatus ?? "skipped" });
      else setStatus({ kind: "error", message: data?.error ?? "Something went wrong. Please try again." });
    } catch {
      setStatus({ kind: "error", message: "Network problem. Please try again." });
    }
  }

  return (
    <section id="book-call" aria-labelledby="lead-heading" className="scroll-mt-6 rounded-2xl border border-neutral-200 bg-white p-6">
      <span id="notify" />
      <h2 id="lead-heading" className="text-xl font-bold">
        Email me this report
      </h2>
      <p className="mt-1 text-sm text-neutral-700">
        We send one email with a link to your report. {PARENT_NAME} may follow up if there is a big saving, and you can ignore it. We never sell your details.
      </p>

      {status.kind === "done" ? (
        <div role="status" className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-950">
          {status.emailStatus === "sent" ? (
            <p>Thanks. Check your inbox for the report link.</p>
          ) : (
            <p>
              Thanks, your details are saved. We could not send the email just now, so keep this page open or copy the share link above. If it does not arrive,
              we will send it by hand.
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate={false}>
          <div className="sm:col-span-2">
            <label htmlFor="lead-email" className="text-sm font-medium">
              Work email <span className="text-neutral-600">(required)</span>
            </label>
            <input id="lead-email" name="email" type="email" required autoComplete="email" maxLength={LEAD_LIMITS.email} className={field} />
          </div>
          <div>
            <label htmlFor="lead-company" className="text-sm font-medium">
              Company <span className="text-neutral-600">(optional)</span>
            </label>
            <input id="lead-company" name="company" type="text" autoComplete="organization" maxLength={LEAD_LIMITS.company} className={field} />
          </div>
          <div>
            <label htmlFor="lead-role" className="text-sm font-medium">
              Role <span className="text-neutral-600">(optional)</span>
            </label>
            <input id="lead-role" name="role" type="text" autoComplete="organization-title" maxLength={LEAD_LIMITS.role} className={field} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="lead-spend" className="text-sm font-medium">
              Monthly LLM spend <span className="text-neutral-600">(optional)</span>
            </label>
            <select id="lead-spend" name="spendBand" defaultValue="" className={field}>
              <option value="">Prefer not to say</option>
              {SPEND_BANDS.map((b) => (
                <option key={b} value={b}>
                  {SPEND_BAND_LABELS[b]}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="alerts" className="mt-1 h-4 w-4 accent-emerald-700" />
              <span>Also tell me when model prices drop enough to change this report.</span>
            </label>
          </div>
          {/* Honeypot: hidden from people and assistive tech, bots fill it in. */}
          <div aria-hidden="true" className="absolute left-[-9999px]">
            <label htmlFor="lead-website">Website</label>
            <input id="lead-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={status.kind === "sending"}
              className="inline-flex h-10 items-center rounded-md bg-emerald-700 px-5 text-sm font-medium text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60"
            >
              {status.kind === "sending" ? "Sending…" : "Email me the report"}
            </button>
            {status.kind === "error" && (
              <p role="alert" className="mt-3 text-sm text-red-800">
                {status.message}
              </p>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
