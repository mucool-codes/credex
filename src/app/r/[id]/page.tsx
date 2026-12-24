import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LeadForm } from "@/components/lead-form";
import { ResultsView } from "@/components/results-view";
import { PARENT_NAME, PRODUCT_NAME } from "@/lib/brand";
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
    <Suspense fallback={<p className="p-10 text-center text-neutral-700">Loading report…</p>}>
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
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-bold">
            {PRODUCT_NAME}
          </Link>
          <span className="text-sm text-neutral-700">by {PARENT_NAME}</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-6 py-10">
        <p className="text-sm text-neutral-700">
          A shared report. It shows workload numbers only; no contact details are ever on this page.{" "}
          <Link href="/" className="font-medium text-emerald-800 underline">
            Run your own numbers
          </Link>
        </p>
        <ResultsView result={report.result} />
        <LeadForm getReportId={async () => report.id} />
      </main>
    </>
  );
}
