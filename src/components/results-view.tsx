import { LeverChart, LEVER_LABELS } from "@/components/lever-chart";
import { formatPct, formatUsd } from "@/lib/format";
import { getModel } from "@/lib/pricing/registry";
import { PROVIDERS } from "@/lib/pricing/registry";
import type { LineResult, WorkloadResult } from "@/lib/engine";
import { PARENT_NAME } from "@/lib/brand";
import { groupByName, type NameGroup } from "@/lib/by-name";

const VERDICT_LABEL: Record<LineResult["verdict"], string> = {
  switch: "Switch",
  optimise_in_place: "Optimise in place",
  already_efficient: "Already efficient",
};

const VERDICT_STYLE: Record<LineResult["verdict"], string> = {
  switch: "bg-emerald-100 text-emerald-900",
  optimise_in_place: "bg-amber-100 text-amber-900",
  already_efficient: "bg-neutral-200 text-neutral-900",
};

function modelName(id: string): string {
  return getModel(id)?.name ?? id;
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" }) {
  return (
    <div className={`rounded-2xl border p-5 ${tone === "good" ? "border-emerald-300 bg-emerald-50" : "border-neutral-200 bg-white"}`}>
      <p className="text-sm font-medium text-neutral-700">{label}</p>
      <p className={`mt-1 text-3xl font-bold tabular-nums sm:text-4xl ${tone === "good" ? "text-emerald-800" : ""}`}>{value}</p>
    </div>
  );
}

export function ResultsView({ result, lineNames }: { result: WorkloadResult; lineNames?: (string | undefined)[] }) {
  const groups = lineNames?.some(Boolean) ? groupByName(result.lines, lineNames) : null;
  return (
    <section aria-labelledby="results-heading" className="space-y-8">
      <h2 id="results-heading" className="text-2xl font-bold tracking-tight">
        Your results
      </h2>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Current monthly spend" value={formatUsd(result.currentMonthly)} />
        <Stat label="Optimised monthly spend" value={formatUsd(result.optimisedMonthly)} />
        <Stat label="Annual savings" value={formatUsd(result.savingsAnnual)} tone="good" />
      </div>

      {result.messaging === "under_50" && (
        <div role="status" className="rounded-xl border border-neutral-300 bg-neutral-50 p-4 text-sm">
          <p className="font-semibold">Honest answer: there is not much to save here.</p>
          <p className="mt-1 text-neutral-700">
            Your possible savings are under $50 a month, which is probably less than the time it takes to change anything. We would rather tell you that than
            invent a number. Prices move often, so you can ask to hear when they drop.
          </p>
          <a href="#notify" className="mt-2 inline-block font-medium text-emerald-800 underline">
            Tell me when prices drop
          </a>
        </div>
      )}
      {result.messaging === "surface_meterline" && (
        <div className="rounded-xl border-2 border-emerald-700 bg-emerald-50 p-5">
          <p className="text-lg font-bold">This is a worthwhile saving: {formatUsd(result.savingsMonthly)} a month.</p>
          <p className="mt-1 text-sm text-neutral-800">
            {PARENT_NAME} helps teams make these changes safely, with migration testing and ongoing cost monitoring. Book a free 30 minute call to go through this
            report.
          </p>
          <a
            href="#book-call"
            className="mt-3 inline-flex h-10 items-center rounded-md bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Talk to {PARENT_NAME}
          </a>
        </div>
      )}

      <div>
        <h3 className="mb-3 text-lg font-semibold">Where the savings come from</h3>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <LeverChart totals={result.leverTotals} />
          <p className="mt-4 text-xs text-neutral-600">
            Levers are applied in a fixed order and each one is measured on what the earlier ones left, so nothing is counted twice.
          </p>
        </div>
      </div>

      {groups && <ByName groups={groups} />}

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Line by line</h3>
        {result.lines.map((l, i) => (
          <LineCard key={l.lineId} line={l} label={lineNames?.[i] ?? `Line ${i + 1}`} />
        ))}
      </div>

      <HowCalculated result={result} />
    </section>
  );
}

function ByName({ groups }: { groups: NameGroup[] }) {
  return (
    <div>
      <h3 className="mb-3 text-lg font-semibold">By client or workflow</h3>
      <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-5">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Monthly cost and possible savings grouped by the name you gave each line</caption>
          <thead>
            <tr className="border-b border-neutral-200 text-neutral-700">
              <th scope="col" className="py-1.5 pr-3 font-medium">Name</th>
              <th scope="col" className="py-1.5 pr-3 text-right font-medium">Now</th>
              <th scope="col" className="py-1.5 pr-3 text-right font-medium">Optimised</th>
              <th scope="col" className="py-1.5 text-right font-medium">Saved a month</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.name ?? "__unnamed"} className="border-b border-neutral-100">
                <th scope="row" className="py-2 pr-3 font-medium">
                  {g.name ?? "Unnamed lines"}
                  <span className="ml-2 text-xs font-normal text-neutral-600">{g.lineCount === 1 ? "1 line" : `${g.lineCount} lines`}</span>
                </th>
                <td className="py-2 pr-3 text-right tabular-nums">{formatUsd(g.currentMonthly)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{formatUsd(g.optimisedMonthly)}</td>
                <td className="py-2 text-right font-semibold tabular-nums text-emerald-800">{formatUsd(g.savingsMonthly)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-neutral-600">Names are private to you. They are not saved with the shareable link or shown on it.</p>
      </div>
    </div>
  );
}

function LineCard({ line, label }: { line: LineResult; label: string }) {
  return (
    <article className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold">
          {label}: {modelName(line.currentModelId)}
        </h4>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${VERDICT_STYLE[line.verdict]}`}>{VERDICT_LABEL[line.verdict]}</span>
      </header>
      <p className="mt-2 text-sm text-neutral-800">{line.reason}</p>
      <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-neutral-600">Now</dt>
          <dd className="font-semibold tabular-nums">{formatUsd(line.currentMonthly)}</dd>
        </div>
        <div>
          <dt className="text-neutral-600">Optimised</dt>
          <dd className="font-semibold tabular-nums">{formatUsd(line.optimisedMonthly)}</dd>
        </div>
        <div>
          <dt className="text-neutral-600">Saved a month</dt>
          <dd className="font-semibold tabular-nums text-emerald-800">{formatUsd(line.savingsMonthly)}</dd>
        </div>
      </dl>
      {line.routing && (
        <p className="mt-3 text-sm text-neutral-700">
          <span className="font-medium">Routing assumption:</span> {formatPct(line.routing.share)} of requests to {modelName(line.routing.modelId)}. {line.routing.reason}
        </p>
      )}
      {line.options.length > 0 && (
        <div className="mt-4">
          <table className="block w-full text-left text-sm sm:table">
            <caption className="mb-2 block w-full text-left text-sm font-medium sm:table-caption">Top model options</caption>
            <thead className="sr-only sm:table-header-group">
              <tr className="border-b border-neutral-200 text-neutral-700">
                <th scope="col" className="py-1.5 pr-3 font-medium">Model</th>
                <th scope="col" className="py-1.5 pr-3 font-medium">Tier</th>
                <th scope="col" className="py-1.5 pr-3 font-medium">Monthly</th>
                <th scope="col" className="py-1.5 font-medium">Trade-off</th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {line.options.slice(0, 3).map((o) => (
                <tr key={o.modelId} className="block border-b border-neutral-100 py-2 align-top sm:table-row sm:py-0">
                  <th scope="row" className="block py-0.5 pr-3 text-left font-medium sm:table-cell sm:py-2">{o.name}</th>
                  <td className="inline-block py-0.5 pr-3 capitalize sm:table-cell sm:py-2">{o.tier}</td>
                  <td className="inline-block py-0.5 pr-3 tabular-nums sm:table-cell sm:py-2">{formatUsd(o.monthlyCost)}</td>
                  <td className="block py-0.5 text-neutral-700 sm:table-cell sm:py-2">{o.tradeoff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

function HowCalculated({ result }: { result: WorkloadResult }) {
  return (
    <details className="rounded-2xl border border-neutral-200 bg-white p-5">
      <summary className="cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
        How was this calculated?
      </summary>
      <div className="mt-4 space-y-5 text-sm">
        <p>
          All numbers come from fixed formulas and a versioned price list ({result.pricingVersion}). No AI is involved in the maths. You can repeat any figure by hand
          from the steps below.
        </p>
        <div>
          <h4 className="font-semibold">Assumptions</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-neutral-800">
            {result.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
        {result.lines.map((l, i) => (
          <div key={l.lineId}>
            <h4 className="font-semibold">
              Line {i + 1}: {modelName(l.currentModelId)}
            </h4>
            <ol className="mt-1 space-y-1 text-neutral-800">
              {l.audit.map((s, j) => (
                <li key={j} className="rounded bg-neutral-50 p-2">
                  <span className="font-medium">{s.lever === "baseline" ? "Baseline" : LEVER_LABELS[s.lever]}:</span> {s.formula}{" "}
                  <span className="tabular-nums text-neutral-700">
                    ({formatUsd(s.monthlyBefore)} to {formatUsd(s.monthlyAfter)})
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
        <div>
          <h4 className="font-semibold">Price sources</h4>
          <ul className="mt-1 space-y-1">
            {PROVIDERS.map((p) => (
              <li key={p.id}>
                <a className="text-emerald-800 underline" href={p.pricingUrl} target="_blank" rel="noopener noreferrer">
                  {p.name} pricing
                </a>{" "}
                <span className="text-neutral-600">checked {p.checkedOn}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}
