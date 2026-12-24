import { formatUsd } from "@/lib/format";
import type { LeverId } from "@/lib/engine";

export const LEVER_LABELS: Record<LeverId, string> = {
  downgrade: "Cheaper model",
  routing: "Smart routing",
  caching: "Prompt caching",
  batch: "Batch (24h)",
  committed: "Committed capacity",
};

/** Each lever keeps one colour everywhere. All pass 3:1 against white; the value is also printed, so colour is never the only cue. */
export const LEVER_COLORS: Record<LeverId, string> = {
  downgrade: "#2541b2",
  routing: "#0e7490",
  caching: "#15803d",
  batch: "#b45309",
  committed: "#7c3aed",
};

export function LeverChart({ totals }: { totals: Record<LeverId, number> }) {
  const entries = (Object.keys(LEVER_LABELS) as LeverId[]).map((k) => ({ id: k, value: totals[k] ?? 0 }));
  const max = Math.max(...entries.map((e) => e.value), 1);
  const total = entries.reduce((s, e) => s + e.value, 0);
  const summary = entries.map((e) => `${LEVER_LABELS[e.id]} ${formatUsd(e.value)} per month`).join(", ");
  return (
    <figure>
      <div role="img" aria-label={`Monthly savings by lever, applied in this order: ${summary}`}>
        {total > 0 && (
          <div className="mb-6 flex h-3.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            {entries
              .filter((e) => e.value > 0)
              .map((e) => (
                <span key={e.id} className="grow-x block h-full" style={{ width: `${(e.value / total) * 100}%`, background: LEVER_COLORS[e.id] }} />
              ))}
          </div>
        )}
        <div className="space-y-3.5">
          {entries.map((e, i) => (
            <div key={e.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[12rem_1fr_6rem]">
              <span className="flex items-center gap-2 font-medium">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: LEVER_COLORS[e.id] }} />
                <span className="text-muted-foreground tabular-nums">{i + 1}</span>
                {LEVER_LABELS[e.id]}
              </span>
              <span className="order-last col-span-2 h-2.5 overflow-hidden rounded-full bg-muted sm:order-none sm:col-span-1" aria-hidden="true">
                <span
                  className="grow-x block h-full rounded-full"
                  style={{ width: `${Math.max((e.value / max) * 100, e.value > 0 ? 2 : 0)}%`, background: LEVER_COLORS[e.id] }}
                />
              </span>
              <span className="text-right font-semibold tabular-nums">{formatUsd(e.value)}</span>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}
