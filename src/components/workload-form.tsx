"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TASK_TYPES, QUALITY_REQUIREMENTS, MAX_LINE_NAME } from "@/lib/engine/schema";
import { MODELS, PROVIDERS } from "@/lib/pricing/registry";
import { blankLine, type FormLine, type LineErrors } from "@/lib/form/form-lines";
import { PRESETS } from "@/lib/form/presets";

const TASK_LABELS: Record<(typeof TASK_TYPES)[number], string> = {
  chat: "Chat",
  classification_extraction: "Classification / extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

const QUALITY_LABELS: Record<(typeof QUALITY_REQUIREMENTS)[number], string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

const inputCls = "field";

interface Props {
  lines: FormLine[];
  errors: Record<string, LineErrors>;
  generalError?: string;
  onChange: (lines: FormLine[]) => void;
  onSubmit: () => void;
}

export function WorkloadForm({ lines, errors, generalError, onChange, onSubmit }: Props) {
  // Editing a field confirms it, so its "Inferred" mark goes away.
  const update = (id: string, patch: Partial<FormLine>) =>
    onChange(
      lines.map((l) =>
        l.id === id ? { ...l, ...patch, inferred: l.inferred?.filter((f) => !(f in patch)) } : l,
      ),
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-5"
      aria-label="Workload"
    >
      <div>
        <p className="mb-3 text-sm font-semibold">Or start from an example</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => onChange(p.build())}
              className="reveal card-solid p-4 text-left transition hover:-translate-y-0.5 hover:border-signal hover:shadow-[0_12px_24px_-14px_rgb(37_65_178/0.5)]"
            >
              <span className="block text-sm font-bold">{p.name}</span>
              <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{p.blurb}</span>
            </button>
          ))}
        </div>
        <p className="hint">Examples are illustrative, not real customer data.</p>
      </div>

      {lines.map((line, i) => {
        const e = errors[line.id] ?? {};
        const f = (name: string) => `${line.id}-${name}`;
        const mark = (name: string) =>
          line.inferred?.includes(name) ? (
            <span className="ml-2 rounded-full bg-warn-soft px-2 py-0.5 text-[0.7rem] font-semibold text-warn">Inferred: please check</span>
          ) : null;
        const num = (name: keyof FormLine, label: string, hint?: string) => (
          <div>
            <label htmlFor={f(name)} className="label">
              {label}
              {mark(name)}
            </label>
            <input
              id={f(name)}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className={inputCls}
              value={line[name] as string}
              aria-invalid={e[name] ? true : undefined}
              aria-describedby={e[name] ? f(name + "-err") : undefined}
              onChange={(ev) => update(line.id, { [name]: ev.target.value })}
            />
            {hint && !e[name] && <p className="hint">{hint}</p>}
            {e[name] && (
              <p id={f(name + "-err")} className="mt-1 text-xs font-medium text-danger">
                {e[name]}
              </p>
            )}
          </div>
        );
        return (
          <fieldset key={line.id} className="reveal card min-w-0 p-5 sm:p-6">
            <legend className="sr-only">Line {i + 1}</legend>
            <div aria-hidden="true" className="mb-5 flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-signal text-sm font-bold text-white">{i + 1}</span>
              <span className="text-base font-bold tracking-tight">Workload line</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2 lg:col-span-3">
                <label htmlFor={f("name")} className="label">
                  Client or workflow name <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  id={f("name")}
                  type="text"
                  maxLength={MAX_LINE_NAME}
                  autoComplete="off"
                  className={inputCls}
                  value={line.name ?? ""}
                  aria-describedby={f("name-hint")}
                  onChange={(ev) => update(line.id, { name: ev.target.value })}
                />
                <p id={f("name-hint")} className="hint">
                  For example a client or a feature. Used to group your results. It stays in this browser and is left out of shared reports.
                </p>
              </div>
              <div className="lg:col-span-2">
                <label htmlFor={f("model")} className="label">
                  Provider and model
                  {mark("modelId")}
                </label>
                <select
                  id={f("model")}
                  className={inputCls}
                  value={line.modelId}
                  onChange={(ev) => update(line.id, { modelId: ev.target.value })}
                >
                  {PROVIDERS.map((p) => (
                    <optgroup key={p.id} label={p.name}>
                      {MODELS.filter((m) => m.provider === p.id).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.tier})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              {num("requestsPerMonth", "Requests per month")}
              {num("avgInputTokens", "Avg input tokens")}
              {num("avgOutputTokens", "Avg output tokens")}
              <div>
                <label htmlFor={f("task")} className="label">
                  Task type
                  {mark("taskType")}
                </label>
                <select
                  id={f("task")}
                  className={inputCls}
                  value={line.taskType}
                  onChange={(ev) => update(line.id, { taskType: ev.target.value as FormLine["taskType"] })}
                >
                  {TASK_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {TASK_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={f("quality")} className="label">
                  Quality requirement
                  {mark("quality")}
                </label>
                <select
                  id={f("quality")}
                  className={inputCls}
                  value={line.quality}
                  onChange={(ev) => update(line.id, { quality: ev.target.value as FormLine["quality"] })}
                >
                  {QUALITY_REQUIREMENTS.map((q) => (
                    <option key={q} value={q}>
                      {QUALITY_LABELS[q]}
                    </option>
                  ))}
                </select>
              </div>
              {num("repeatedPrefixPct", "Repeated prefix (%)", "Share of input that is the same every time, such as a system prompt.")}
              {num("batchablePct", "Can wait 24h (%)", "Share of requests that do not need an instant answer.")}
            </div>
            {lines.length > 1 && (
              <div className="mt-4 flex justify-end">
                <Button type="button" variant="ghost" size="sm" onClick={() => onChange(lines.filter((l) => l.id !== line.id))}>
                  <Trash2 className="size-4" aria-hidden="true" /> Remove line {i + 1}
                </Button>
              </div>
            )}
          </fieldset>
        );
      })}

      {generalError && (
        <p role="alert" className="rounded-xl bg-white p-3 text-sm font-semibold text-danger shadow-sm">
          {generalError}
        </p>
      )}
      <div className="card sticky bottom-3 z-30 flex items-center gap-2 !rounded-3xl p-2 sm:gap-3 sm:!rounded-full sm:pl-3">
        <Button type="button" variant="outline" className="shrink-0" disabled={lines.length >= 50} onClick={() => onChange([...lines, blankLine()])}>
          <Plus className="size-4" aria-hidden="true" /> Add line
        </Button>
        <p className="hidden flex-1 text-xs text-muted-foreground md:block">Your inputs are saved in this browser only.</p>
        <Button type="submit" size="lg" className="flex-1 md:ml-auto md:flex-none">
          Calculate my savings
        </Button>
      </div>
    </form>
  );
}
