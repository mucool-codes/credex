import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main className="mx-auto max-w-xl flex-1 px-6 py-24 text-center">
      <h1 className="text-2xl font-bold">We could not find that report</h1>
      <p className="mt-3 text-neutral-700">The link may be mistyped, or the report may have been removed.</p>
      <Link href="/" className="mt-6 inline-flex h-10 items-center rounded-md bg-emerald-700 px-5 text-sm font-medium text-white hover:bg-emerald-800">
        Make a new report
      </Link>
    </main>
  );
}
