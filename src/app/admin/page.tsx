import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ADMIN_COOKIE, adminSecret, sessionValid } from "@/lib/admin/auth";
import { selectRows, supabaseConfigured } from "@/lib/server/supabase";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

interface Lead {
  id: string;
  email: string;
  company: string | null;
  role: string | null;
  spend_band: string | null;
  report_id: string | null;
  wants_price_alerts: boolean;
  email_status: string;
  created_at: string;
}

const DAY = 86_400_000;

async function load() {
  // Each query is independent: one failing panel must not hide the others.
  const [leads, reports, spend] = await Promise.all([
    selectRows<Lead>("leads", "select=id,email,company,role,spend_band,report_id,wants_price_alerts,email_status,created_at&order=created_at.desc&limit=1000").catch(() => null),
    selectRows<{ id: string; created_at: string }>("reports", "select=id,created_at&order=created_at.desc&limit=1000").catch(() => null),
    selectRows<{ day: string; micro_usd: number }>("llm_spend", "select=day,micro_usd&order=day.desc&limit=7").catch(() => null),
  ]);
  return { leads, reports, spend };
}

const since = (rows: { created_at: string }[], ms: number) => rows.filter((r) => Date.now() - Date.parse(r.created_at) < ms).length;

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 p-4">
      <dt className="text-sm text-neutral-700">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold">{value}</dd>
      {note && <p className="mt-1 text-xs text-neutral-600">{note}</p>}
    </div>
  );
}

export default function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  // Request data (cookies, query) is read inside Suspense, as the app's cache-components setting requires.
  return (
    <Suspense fallback={<main className="p-8">Loading…</main>}>
      <AdminContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminContent({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  // Read the request first so this is never prerendered at build time, when the secret is not set.
  const jar = await cookies();
  const secret = adminSecret();
  if (!secret) notFound();
  if (!sessionValid(jar.get(ADMIN_COOKIE)?.value, secret)) {
    const { error } = await searchParams;
    return (
      <main className="mx-auto w-full max-w-sm px-4 py-16">
        <h1 className="text-xl font-semibold">Admin sign-in</h1>
        <form method="post" action="/api/admin/login" className="mt-4 space-y-3">
          <label htmlFor="password" className="block text-sm font-medium">
            Password
          </label>
          <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={256} className="w-full rounded-md border border-neutral-300 p-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700" />
          {error && <p role="alert" className="text-sm text-red-700">Sign-in failed.</p>}
          <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            Sign in
          </button>
        </form>
      </main>
    );
  }

  if (!supabaseConfigured()) return <main className="p-8">Database is not configured.</main>;
  const { leads, reports, spend } = await load();
  const unavailable = "Unavailable";
  const emailCounts = (leads ?? []).reduce<Record<string, number>>((a, l) => ({ ...a, [l.email_status]: (a[l.email_status] ?? 0) + 1 }), {});
  const today = spend?.[0];
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Admin dashboard</h1>
      <p className="mt-1 text-sm text-neutral-700">Private. Shows lead emails. Counts cover the latest 1,000 rows.</p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Reports created" value={reports ? String(reports.length) : unavailable} note={reports ? `${since(reports, DAY)} in the last 24h, ${since(reports, 7 * DAY)} in 7 days` : undefined} />
        <Stat label="Leads captured" value={leads ? String(leads.length) : unavailable} note={leads ? `${since(leads, DAY)} in the last 24h, ${since(leads, 7 * DAY)} in 7 days` : undefined} />
        <Stat
          label="Report → lead rate"
          value={reports && leads && reports.length > 0 ? `${Math.round((leads.length / reports.length) * 100)}%` : unavailable}
          note="Leads divided by reports created (reports are created when shared or emailed)."
        />
        <Stat
          label="LLM spend today (UTC)"
          value={today ? `$${(today.micro_usd / 1_000_000).toFixed(2)}` : spend ? "$0.00" : unavailable}
          note={spend ? "Cap is $5/day." : "Run migration 0003 to enable this panel."}
        />
      </dl>
      <p className="mt-4 text-sm text-neutral-700">
        Email delivery: {Object.keys(emailCounts).length ? Object.entries(emailCounts).map(([k, v]) => `${k} ${v}`).join(", ") : "no leads yet"}. Intake success rate and latency are not
        recorded yet, so they are not shown.
      </p>
      <h2 className="mt-8 text-lg font-semibold">Latest leads</h2>
      {!leads ? (
        <p className="mt-2 text-sm">Could not load leads.</p>
      ) : leads.length === 0 ? (
        <p className="mt-2 text-sm">No leads yet.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Latest leads, newest first</caption>
            <thead>
              <tr className="border-b border-neutral-300">
                {["When (UTC)", "Email", "Company", "Role", "Spend band", "Alerts", "Email", "Report"].map((h) => (
                  <th key={h} scope="col" className="py-2 pr-4 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leads.slice(0, 100).map((l) => (
                <tr key={l.id} className="border-b border-neutral-200 align-top">
                  <td className="py-2 pr-4 whitespace-nowrap">{l.created_at.slice(0, 16).replace("T", " ")}</td>
                  <td className="py-2 pr-4">{l.email}</td>
                  <td className="py-2 pr-4">{l.company ?? "—"}</td>
                  <td className="py-2 pr-4">{l.role ?? "—"}</td>
                  <td className="py-2 pr-4">{l.spend_band ?? "—"}</td>
                  <td className="py-2 pr-4">{l.wants_price_alerts ? "yes" : "no"}</td>
                  <td className="py-2 pr-4">{l.email_status}</td>
                  <td className="py-2 pr-4">{l.report_id ? <a className="underline" href={`/r/${l.report_id}`}>{l.report_id}</a> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
