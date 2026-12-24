import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LeadForm } from "@/components/lead-form";
import { ResultsView } from "@/components/results-view";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { PRODUCT_NAME } from "@/lib/brand";
import { formatUsd } from "@/lib/format";
import { getReport } from "@/lib/reports";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) return { title: PRODUCT_NAME, robots: { index: false } };
  const title = `Possible LLM savings: ${formatUsd(report.result.savingsAnnual)} a year`;
  const description = `${formatUsd(report.result.currentMonthly)} a month now, ${formatUsd(report.result.optimisedMonthly)} optimised. Free report by ${PRODUCT_NAME}.`;
  return {
    title,
    description,
    // Reports are public by link only; keep them out of search results.
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function ReportPage({ params }: Props) {
  // Report data is read per request, so it streams in behind a fallback instead of blocking the shell.
  return (
    <Suspense fallback={<p className="p-10 text-center text-muted-foreground">Loading report…</p>}>
      <Report params={params} />
    </Suspense>
  );
}

async function Report({ params }: Props) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) notFound();
  return (
    <>
      <SiteHeader cta={false} />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-12 px-6 pb-4 pt-12">
        <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            <span className="font-bold text-ink">A shared report.</span> It shows workload numbers only; no contact details are ever on this page.
          </p>
          <Link href="/" className="btn btn-primary h-10 shrink-0 px-5">
            Run your own numbers
          </Link>
        </div>
        <ResultsView result={report.result} />
        <LeadForm reportId={report.id} />
      </main>
      <SiteFooter />
    </>
  );
}
