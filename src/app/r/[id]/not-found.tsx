import Link from "next/link";
import { SiteHeader } from "@/components/site-chrome";

export default function ReportNotFound() {
  return (
    <>
      <SiteHeader cta={false} />
      <main className="mx-auto max-w-xl flex-1 px-6 py-24 text-center">
        <h1 className="text-4xl font-bold tracking-[-0.03em]">We could not find that report</h1>
        <p className="mt-3 text-muted-foreground">The link may be mistyped, or the report may have been removed.</p>
        <Link href="/" className="btn btn-primary mt-8 h-12 px-7">
          Make a new report
        </Link>
      </main>
    </>
  );
}
