import { LEVER_COLORS, LEVER_LABELS } from "@/components/lever-chart";
import { calculateWorkload, type LeverId } from "@/lib/engine";
import { formatUsd } from "@/lib/format";
import { parseFormLines } from "@/lib/form/form-lines";
import { PRESETS } from "@/lib/form/presets";

/** A real report from this tool's own engine, on the "support chatbot" example workload. Not customer data. */
export function HeroSample() {
  const parsed = parseFormLines(PRESETS[0].raw.map((l, i) => ({ id: `sample-${i}`, ...l })));
  if (!parsed.ok) return null;
  const r = calculateWorkload(parsed.lines);
  const levers = (Object.keys(LEVER_LABELS) as LeverId[]).filter((k) => r.leverTotals[k] > 0);
  const max = Math.max(...levers.map((k) => r.leverTotals[k]), 1);
  const pct = r.currentMonthly > 0 ? Math.round((r.savingsMonthly / r.currentMonthly) * 100) : 0;
  return (
    <figure className="card relative p-6 sm:p-7" aria-label="Example report">
      <figcaption className="flex items-center justify-between">
        <span className="eyebrow">Example report</span>
        <span className="rounded-full bg-signal-soft px-3 py-1 text-xs font-semibold text-signal">Support chatbot</span>
      </figcaption>
      <p className="mt-5 text-sm font-medium text-muted-foreground">Possible savings</p>
      <p className="mt-1 text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
        {formatUsd(r.savingsAnnual)}
        <span className="ml-2 text-lg font-semibold text-muted-foreground">a year</span>
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        {formatUsd(r.currentMonthly)} a month now, {formatUsd(r.optimisedMonthly)} optimised ({pct}% less)
      </p>
      <ul className="mt-6 space-y-3">
        {levers.map((k) => (
          <li key={k} className="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-3 text-sm">
            <span className="font-medium">{LEVER_LABELS[k]}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-muted">
              <span className="block h-full origin-left rounded-full" style={{ width: `${(r.leverTotals[k] / max) * 100}%`, background: LEVER_COLORS[k] }} />
            </span>
            <span className="text-right font-semibold tabular-nums">{formatUsd(r.leverTotals[k])}</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 border-t border-ink/10 pt-4 text-xs text-muted-foreground">
        An illustrative workload, not a real customer: 300,000 chats and 60,000 classifications a month on Claude Opus 5.6. Computed live by this tool&apos;s own engine.
      </p>
    </figure>
  );
}
