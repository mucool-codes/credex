"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WorkloadResult } from "@/lib/engine";
import { getModel } from "@/lib/pricing/registry";
import { MAX_SPOTCHECK_CHARS } from "@/lib/spotcheck/limits";

type Answer =
  | { status: "ok"; text: string; latencyMs: number }
  | { status: "unavailable"; reason: string };
interface Side {
  modelId: string;
  modelName: string;
  answer: Answer;
}

const UNAVAILABLE: Record<string, string> = {
  no_credits: "Unavailable right now: our live-model budget is used up, so this model could not answer. We did not substitute another model.",
  not_configured: "Unavailable right now: the live spot-check is not set up.",
  not_mapped: "Unavailable: we have no live endpoint for this model yet. We did not substitute another model.",
  model_unavailable: "Unavailable: the provider could not serve exactly this model. We did not substitute another model.",
  timeout: "Unavailable: this model took too long to answer.",
  error: "Unavailable: the provider returned an error.",
};

const modelName = (id: string) => getModel(id)?.name ?? id;

/** Picks the line with the biggest saving whose recommended model differs from the current one. */
export function pickSpotcheckLine(result: WorkloadResult) {
  return [...result.lines]
    .filter((l) => l.recommendedModelId !== l.currentModelId)
    .sort((a, b) => b.savingsMonthly - a.savingsMonthly)[0];
}

export function SpotCheck({ result }: { result: WorkloadResult }) {
  const line = pickSpotcheckLine(result);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const [sides, setSides] = useState<{ current: Side; recommended: Side }>();
  if (!line) return null;

  async function run() {
    if (!line) return;
    setBusy(true);
    setMessage(undefined);
    setSides(undefined);
    try {
      const res = await fetch("/api/spotcheck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, currentModelId: line.currentModelId, recommendedModelId: line.recommendedModelId }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; current?: Side; recommended?: Side };
      if (data.ok && data.current && data.recommended) setSides({ current: data.current, recommended: data.recommended });
      else setMessage(data.message ?? "The spot-check is unavailable right now. Your cost report above is unaffected.");
    } catch {
      setMessage("The spot-check is unavailable right now. Your cost report above is unaffected.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="spot-heading" className="rounded-xl border border-neutral-200 bg-white p-4">
      <h3 id="spot-heading" className="text-lg font-semibold">
        Live spot-check: see both answers
      </h3>
      <p className="mt-1 text-sm text-neutral-700">
        Paste one real prompt and compare {modelName(line.currentModelId)} (your current model) with {modelName(line.recommendedModelId)} (our recommendation), the
        biggest saving in your report. Optional, and a quality check only: your cost numbers do not change.
      </p>
      <label htmlFor="spot-text" className="mt-3 block text-sm font-medium">
        Your prompt
      </label>
      <textarea
        id="spot-text"
        value={prompt}
        maxLength={MAX_SPOTCHECK_CHARS}
        rows={4}
        onChange={(e) => setPrompt(e.target.value)}
        className="mt-1 w-full rounded-md border border-neutral-300 bg-white p-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700"
      />
      <p className="mt-1 text-xs text-neutral-600">
        {prompt.length}/{MAX_SPOTCHECK_CHARS} characters. Your prompt is sent to the model providers (through OpenRouter) to get the answers. We do not store it.
        Don&apos;t include secrets or personal data. Limited to a few checks per hour.
      </p>
      <div className="mt-2">
        <Button type="button" onClick={run} disabled={busy || prompt.trim() === ""}>
          <FlaskConical className="size-4" aria-hidden="true" /> {busy ? "Asking both models…" : "Compare the two answers"}
        </Button>
      </div>
      <p role="status" aria-live="polite" className="mt-2 text-sm text-amber-800">
        {message}
      </p>
      {sides && (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {([
            ["Current", sides.current],
            ["Recommended", sides.recommended],
          ] as const).map(([label, s]) => (
            <article key={s.modelId} className="rounded-lg border border-neutral-200 p-3">
              <h4 className="text-sm font-semibold">
                {label}: {s.modelName}
              </h4>
              {s.answer.status === "ok" ? (
                <>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-800">{s.answer.text}</p>
                  <p className="mt-2 text-xs text-neutral-600">Answered in {(s.answer.latencyMs / 1000).toFixed(1)} s</p>
                </>
              ) : (
                <p className="mt-2 text-sm text-amber-800">{UNAVAILABLE[s.answer.reason] ?? UNAVAILABLE.error}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
