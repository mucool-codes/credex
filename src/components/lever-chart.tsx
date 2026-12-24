import { formatUsd } from "@/lib/format";
import type { LeverId } from "@/lib/engine";

export const LEVER_LABELS: Record<LeverId, string> = {
  downgrade: "Cheaper model",
  routing: "Smart routing",
  caching: "Prompt caching",
  batch: "Batch (24h)",
  committed: "Committed capacity",
};

export function LeverChart({ totals }: { totals: Record<LeverId, number> }) {
  const entries = (Object.keys(LEVER_LABELS) as LeverId[]).map((k) => ({ id: k, value: totals[k] ?? 0 }));
  const max = Math.max(...entries.map((e) => e.value), 1);
  const summary = entries.map((e) => `${LEVER_LABELS[e.id]} ${formatUsd(e.value)} per month`).join(", ");
  return (
    <figure>
      <div role="img" aria-label={`Monthly savings by lever, applied in this order: ${summary}`} className="space-y-3">
        {entries.map((e) => (
          <div key={e.id} className="grid grid-cols-[8.5rem_1fr_5.5rem] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_6rem]">
            <span className="text-neutral-800">{LEVER_LABELS[e.id]}</span>
            <span className="h-4 rounded-full bg-neutral-100">
              <span
                className="block h-4 rounded-full bg-emerald-600"
                style={{ width: `${Math.max((e.value / max) * 100, e.value > 0 ? 2 : 0)}%` }}
              />
            </span>
            <span className="text-right font-semibold tabular-nums">{formatUsd(e.value)}</span>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}
