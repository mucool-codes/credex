"use client";

import { useId, useMemo, useState } from "react";
import { formatUsd } from "@/lib/format";
import type { WorkloadLine } from "@/lib/engine";
import { NO_ADJUSTMENT, runWhatIf, SCENARIO_NAMES, type WhatIfInputs } from "@/lib/what-if";

const SCENARIO_NOTE: Record<(typeof SCENARIO_NAMES)[number], string> = {
  conservative: "60% cache hit rate, half the assumed routing share, no committed discount",
  expected: "the default assumptions used in your results above",
  optimistic: "95% cache hit rate, 1.5x the routing share, committed discount on",
};

interface SliderDef {
  key: keyof WhatIfInputs;
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}

const SLIDERS: SliderDef[] = [
  { key: "trafficPct", label: "Traffic growth", hint: "Change in requests per month", min: -50, max: 300, step: 5, unit: "%" },
  { key: "tokensPct", label: "Tokens per request", hint: "Change in average input and output length", min: -50, max: 200, step: 5, unit: "%" },
  { key: "cachingPoints", label: "Cacheable prompt share", hint: "Points added to the repeated-prefix share on every line", min: -100, max: 100, step: 5, unit: " pts" },
  { key: "batchPoints", label: "Batch-friendly share", hint: "Points added to the share that can wait 24 hours", min: -100, max: 100, step: 5, unit: " pts" },
];

function Slider({ def, value, onChange }: { def: SliderDef; value: number; onChange: (n: number) => void }) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-bold">
          {def.label}
        </label>
        <output htmlFor={id} className="rounded-full bg-signal-soft px-2.5 py-0.5 text-sm font-bold tabular-nums text-signal">
          {value > 0 ? "+" : ""}
          {value}
          {def.unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={def.min}
        max={def.max}
        step={def.step}
        value={value}
        aria-describedby={hintId}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ "--pct": `${((value - def.min) / (def.max - def.min)) * 100}%` } as React.CSSProperties}
        className="slider mt-3 w-full"
      />
      <p id={hintId} className="hint">
        {def.hint}
      </p>
    </div>
  );
}

/** Try changes on your own numbers. Recalculates in the browser with the same engine as the results above. */
export function WhatIf({ lines }: { lines: WorkloadLine[] }) {
  const [w, setW] = useState<WhatIfInputs>(NO_ADJUSTMENT);
  const outcome = useMemo(() => runWhatIf(lines, w), [lines, w]);
  const changed = (Object.keys(w) as (keyof WhatIfInputs)[]).some((k) => w[k] !== 0);

  return (
    <section aria-labelledby="whatif-heading" className="reveal card p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="whatif-heading" className="text-2xl font-bold tracking-[-0.02em]">
            What if things change?
          </h3>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Move the sliders to plan ahead. Everything is recalculated in your browser with the same fixed formulas, and no AI is used. Your report and any shared
            link stay as calculated.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setW(NO_ADJUSTMENT)}
          disabled={!changed}
          className="btn btn-outline h-9 px-4 text-sm"
        >
          Reset
        </button>
      </div>

      <div className="mt-6 grid gap-7 sm:grid-cols-2">
        {SLIDERS.map((def) => (
          <Slider key={def.key} def={def} value={w[def.key]} onChange={(n) => setW((p) => ({ ...p, [def.key]: n }))} />
        ))}
      </div>

      <div className="mt-6">
        <table className="block w-full text-left text-sm sm:table">
          <caption className="mb-2 block w-full text-left text-sm font-medium sm:table-caption">
            Savings under three sets of assumptions{changed ? ", after your changes" : ""}
          </caption>
          <thead className="sr-only sm:table-header-group">
            <tr className="border-b border-ink/10 text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-medium">Scenario</th>
              <th scope="col" className="py-2 pr-3 font-medium">Current monthly</th>
              <th scope="col" className="py-2 pr-3 font-medium">Optimised monthly</th>
              <th scope="col" className="py-2 pr-3 font-medium">Annual savings</th>
              {changed && <th scope="col" className="py-2 font-medium">Change in annual savings</th>}
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {SCENARIO_NAMES.map((s) => {
              const a = outcome.adjusted[s];
              const delta = a.savingsAnnual - outcome.base[s].savingsAnnual;
              return (
                <tr key={s} className="block border-b border-ink/5 py-2 align-top sm:table-row sm:py-0">
                  <th scope="row" className="block pb-1 pr-3 text-left font-medium sm:table-cell sm:py-2">
                    <span className="capitalize">{s}</span>
                    <span className="block text-xs font-normal text-muted-foreground">{SCENARIO_NOTE[s]}</span>
                  </th>
                  <td data-label="Current monthly" className="flex justify-between gap-4 py-0.5 before:font-normal before:text-muted-foreground before:content-[attr(data-label)] sm:table-cell sm:py-2 sm:before:content-none pr-3 tabular-nums">{formatUsd(a.currentMonthly)}</td>
                  <td data-label="Optimised monthly" className="flex justify-between gap-4 py-0.5 before:font-normal before:text-muted-foreground before:content-[attr(data-label)] sm:table-cell sm:py-2 sm:before:content-none pr-3 tabular-nums">{formatUsd(a.optimisedMonthly)}</td>
                  <td data-label="Annual savings" className="flex justify-between gap-4 py-0.5 before:font-normal before:text-muted-foreground before:content-[attr(data-label)] sm:table-cell sm:py-2 sm:before:content-none pr-3 font-semibold tabular-nums text-good">{formatUsd(a.savingsAnnual)}</td>
                  {changed && (
                    <td data-label="Change in annual savings" className="flex justify-between gap-4 py-0.5 before:font-normal before:text-muted-foreground before:content-[attr(data-label)] sm:table-cell sm:py-2 sm:before:content-none tabular-nums">
                      {delta === 0 ? "No change" : `${delta > 0 ? "+" : "-"}${formatUsd(Math.abs(delta))}`}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p aria-live="polite" className="mt-4 text-xs text-muted-foreground">
        {changed
          ? "Showing your adjusted workload. Bigger traffic raises both the bill and the savings; savings are never invented, they come from the same price list."
          : "Showing your workload as entered. Move a slider to see the effect."}
      </p>
    </section>
  );
}
