import { CountUp } from "@/components/count-up";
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
  switch: "bg-good-soft text-good",
  optimise_in_place: "bg-warn-soft text-warn",
  already_efficient: "bg-muted text-ink",
};

function modelName(id: string): string {
  return getModel(id)?.name ?? id;
}

function Hero({ result }: { result: WorkloadResult }) {
  const pct = result.currentMonthly > 0 ? Math.round((result.savingsMonthly / result.currentMonthly) * 100) : 0;
  const optimisedShare = result.currentMonthly > 0 ? (result.optimisedMonthly / result.currentMonthly) * 100 : 100;
  return (
    <div className="reveal relative overflow-hidden rounded-[2rem] bg-ink p-7 text-white shadow-[0_30px_60px_-28px_rgb(20_26_51/0.8)] sm:p-10">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 size-96 rounded-full bg-signal/50 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-16 size-80 rounded-full bg-[#16a34a]/20 blur-3xl" />
      <div className="relative">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[#b9c6ff]">Annual savings</p>
        <p className="mt-2 text-6xl font-bold leading-none tracking-[-0.04em] tabular-nums sm:text-8xl">
          <CountUp value={result.savingsAnnual} />
          <span className="ml-3 text-xl font-semibold tracking-normal text-[#b9c6ff] sm:text-3xl">a year</span>
        </p>
        {pct > 0 && (
          <p className="mt-4 inline-flex rounded-full bg-[#9fe8b4] px-3.5 py-1 text-sm font-bold text-[#0b3d1d]">{pct}% less than today</p>
        )}
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-sm text-[#c9d1ee]">Current monthly spend</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{formatUsd(result.currentMonthly)}</p>
            <div aria-hidden="true" className="mt-3 h-2.5 rounded-full bg-white/15">
              <div className="h-full w-full rounded-full bg-white/70" />
            </div>
          </div>
          <div>
            <p className="text-sm text-[#c9d1ee]">Optimised monthly spend</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-[#9fe8b4]">{formatUsd(result.optimisedMonthly)}</p>
            <div aria-hidden="true" className="mt-3 h-2.5 rounded-full bg-white/15">
              <div className="grow-x h-full rounded-full bg-[#9fe8b4]" style={{ width: `${Math.max(optimisedShare, 1.5)}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="reveal mb-4">
      <h3 className="text-2xl font-bold tracking-[-0.02em]">{children}</h3>
      {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function ResultsView({ result, lineNames }: { result: WorkloadResult; lineNames?: (string | undefined)[] }) {
  const groups = lineNames?.some(Boolean) ? groupByName(result.lines, lineNames) : null;
  return (
    <section aria-labelledby="results-heading" className="space-y-10">
      <div className="reveal">
        <p className="eyebrow">Your report</p>
        <h2 id="results-heading" className="mt-1 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
          Your results
        </h2>
      </div>

      <Hero result={result} />

      {result.messaging === "under_50" && (
        <div role="status" className="reveal card p-6">
          <p className="text-lg font-bold">Honest answer: there is not much to save here.</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Your possible savings are under $50 a month, which is probably less than the time it takes to change anything. We would rather tell you that than
            invent a number. Prices move often, so you can ask to hear when they drop.
          </p>
          <a href="#notify" className="btn btn-primary mt-4 h-10 px-5">
            Tell me when prices drop
          </a>
        </div>
      )}
      {result.messaging === "surface_meterline" && (
        <div className="reveal relative overflow-hidden rounded-3xl bg-signal p-6 text-white shadow-[0_24px_50px_-24px_rgb(37_65_178/0.8)] sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-white/15 blur-2xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <p className="text-2xl font-bold tracking-tight">This is a worthwhile saving: {formatUsd(result.savingsMonthly)} a month.</p>
              <p className="mt-2 text-sm leading-relaxed text-[#e4e9ff]">
                {PARENT_NAME} helps teams make these changes safely, with migration testing and ongoing cost monitoring. Book a free 30 minute call to go through
                this report.
              </p>
            </div>
            <a href="#book-call" className="btn btn-light h-12 shrink-0 px-6">
              Talk to {PARENT_NAME}
            </a>
          </div>
        </div>
      )}

      <div>
        <SectionTitle sub="Each lever's saving, in the order it is applied.">Where the savings come from</SectionTitle>
        <div className="reveal card p-6 sm:p-7">
          <LeverChart totals={result.leverTotals} />
          <p className="mt-5 border-t border-ink/10 pt-4 text-xs text-muted-foreground">
            Levers are applied in a fixed order and each one is measured on what the earlier ones left, so nothing is counted twice.
          </p>
        </div>
      </div>

      {groups && <ByName groups={groups} />}

      <div>
        <SectionTitle>Line by line</SectionTitle>
        <div className="space-y-4">
          {result.lines.map((l, i) => (
            <LineCard key={l.lineId} line={l} index={i + 1} label={lineNames?.[i] ?? `Line ${i + 1}`} />
          ))}
        </div>
      </div>

      <HowCalculated result={result} />
    </section>
  );
}

function ByName({ groups }: { groups: NameGroup[] }) {
  return (
    <div>
      <SectionTitle>By client or workflow</SectionTitle>
      <div className="reveal card overflow-x-auto p-6">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Monthly cost and possible savings grouped by the name you gave each line</caption>
          <thead>
            <tr className="border-b border-ink/10 text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-semibold">Name</th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">Now</th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">Optimised</th>
              <th scope="col" className="py-2 text-right font-semibold">Saved a month</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.name ?? "__unnamed"} className="border-b border-ink/5 last:border-0">
                <th scope="row" className="py-3 pr-3 font-semibold">
                  {g.name ?? "Unnamed lines"}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">{g.lineCount === 1 ? "1 line" : `${g.lineCount} lines`}</span>
                </th>
                <td className="py-3 pr-3 text-right tabular-nums">{formatUsd(g.currentMonthly)}</td>
                <td className="py-3 pr-3 text-right tabular-nums">{formatUsd(g.optimisedMonthly)}</td>
                <td className="py-3 text-right font-bold tabular-nums text-good">{formatUsd(g.savingsMonthly)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted-foreground">Names are private to you. They are not saved with the shareable link or shown on it.</p>
      </div>
    </div>
  );
}

function LineCard({ line, label, index }: { line: LineResult; label: string; index: number }) {
  return (
    <article className="reveal card p-5 sm:p-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-signal text-sm font-bold text-white">
            {index}
          </span>
          <h4 className="text-lg font-bold tracking-tight">
            {label}: {modelName(line.currentModelId)}
          </h4>
        </div>
        <span className={`rounded-full px-3.5 py-1 text-xs font-bold ${VERDICT_STYLE[line.verdict]}`}>{VERDICT_LABEL[line.verdict]}</span>
      </header>
      <p className="mt-3 text-sm leading-relaxed text-ink/90">{line.reason}</p>
      <dl className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-2xl bg-muted/70 p-3 sm:p-4">
          <dt className="text-xs font-medium text-muted-foreground">Now</dt>
          <dd className="mt-0.5 text-lg font-bold tabular-nums sm:text-xl">{formatUsd(line.currentMonthly)}</dd>
        </div>
        <div className="rounded-2xl bg-muted/70 p-3 sm:p-4">
          <dt className="text-xs font-medium text-muted-foreground">Optimised</dt>
          <dd className="mt-0.5 text-lg font-bold tabular-nums sm:text-xl">{formatUsd(line.optimisedMonthly)}</dd>
        </div>
        <div className="rounded-2xl bg-good-soft p-3 sm:p-4">
          <dt className="text-xs font-medium text-good">Saved a month</dt>
          <dd className="mt-0.5 text-lg font-bold tabular-nums text-good sm:text-xl">{formatUsd(line.savingsMonthly)}</dd>
        </div>
      </dl>
      {line.routing && (
        <p className="mt-4 rounded-2xl border border-signal/20 bg-signal-soft/50 p-3 text-sm text-ink/90">
          <span className="font-bold">Routing assumption:</span> {formatPct(line.routing.share)} of requests to {modelName(line.routing.modelId)}. {line.routing.reason}
        </p>
      )}
      {line.options.length > 0 && (
        <div className="mt-6">
          <h5 className="mb-3 text-sm font-bold">Top model options</h5>
          <ul className="grid gap-3 md:grid-cols-3">
            {line.options.slice(0, 3).map((o, k) => (
              <li key={o.modelId} className={`rounded-2xl border p-4 ${k === 0 ? "border-signal bg-white shadow-[0_10px_24px_-14px_rgb(37_65_178/0.5)]" : "border-ink/10 bg-white/70"}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold leading-snug">{o.name}</p>
                  {k === 0 && <span className="shrink-0 rounded-full bg-signal px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-white">Best</span>}
                </div>
                <p className="mt-1 flex items-center gap-2 text-sm">
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold capitalize">{o.tier}</span>
                  <span className="font-bold tabular-nums">{formatUsd(o.monthlyCost)}</span>
                  <span className="text-xs text-muted-foreground">a month</span>
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{o.tradeoff}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

function HowCalculated({ result }: { result: WorkloadResult }) {
  return (
    <details className="reveal card group p-6">
      <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-bold [&::-webkit-details-marker]:hidden">
        How was this calculated?
        <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-signal-soft text-signal transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="mt-5 space-y-6 text-sm">
        <p className="leading-relaxed">
          All numbers come from fixed formulas and a versioned price list ({result.pricingVersion}). No AI is involved in the maths. You can repeat any figure by hand
          from the steps below.
        </p>
        <div>
          <h4 className="font-bold">Assumptions</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-ink/90">
            {result.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
        {result.lines.map((l, i) => (
          <div key={l.lineId}>
            <h4 className="font-bold">
              Line {i + 1}: {modelName(l.currentModelId)}
            </h4>
            <ol className="mt-2 space-y-1.5">
              {l.audit.map((s, j) => (
                <li key={j} className="rounded-xl bg-muted/70 p-3 leading-relaxed">
                  <span className="font-bold">{s.lever === "baseline" ? "Baseline" : LEVER_LABELS[s.lever]}:</span> {s.formula}{" "}
                  <span className="tabular-nums text-muted-foreground">
                    ({formatUsd(s.monthlyBefore)} to {formatUsd(s.monthlyAfter)})
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
        <div>
          <h4 className="font-bold">Price sources</h4>
          <ul className="mt-2 space-y-1">
            {PROVIDERS.map((p) => (
              <li key={p.id}>
                <a className="font-semibold text-signal underline underline-offset-2" href={p.pricingUrl} target="_blank" rel="noopener noreferrer">
                  {p.name} pricing
                </a>{" "}
                <span className="text-muted-foreground">checked {p.checkedOn}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}
