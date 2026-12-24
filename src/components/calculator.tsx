"use client";

import { useEffect, useRef, useState } from "react";
import { WorkloadForm } from "@/components/workload-form";
import { IntakePanel } from "@/components/intake-panel";
import { ResultsView } from "@/components/results-view";
import { LeadForm } from "@/components/lead-form";
import { calculateWorkload, type WorkloadResult } from "@/lib/engine";
import { blankLine, loadSaved, parseFormLines, STORAGE_KEY, type FormLine, type LineErrors } from "@/lib/form/form-lines";

export function Calculator() {
  const [lines, setLines] = useState<FormLine[]>(() => [blankLine()]);
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [general, setGeneral] = useState<string>();
  const [result, setResult] = useState<WorkloadResult | null>(null);
  const [loaded, setLoaded] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Restore saved form after mount (localStorage does not exist during server render).
  useEffect(() => {
    const saved = loadSaved(window.localStorage.getItem(STORAGE_KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setLines(saved);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Storage full or blocked: the form still works, it just will not persist.
    }
  }, [lines, loaded]);

  function submit() {
    const parsed = parseFormLines(lines);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setGeneral(parsed.general ?? "Some fields need fixing before we can calculate.");
      setResult(null);
      return;
    }
    setErrors({});
    setGeneral(undefined);
    try {
      setResult(calculateWorkload(parsed.lines));
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setGeneral("Something went wrong while calculating. Please check your inputs and try again.");
    }
  }

  return (
    <div className="space-y-12">
      <IntakePanel
        onExtracted={(l) => {
          setLines(l);
          setResult(null);
          setErrors({});
          setGeneral(undefined);
        }}
      />
      <WorkloadForm
        lines={lines}
        errors={errors}
        generalError={general}
        onChange={(l) => {
          setLines(l);
          setResult(null);
        }}
        onSubmit={submit}
      />
      <div ref={resultsRef} tabIndex={-1} className="scroll-mt-6 outline-none">
        {result && (
          <div className="space-y-10">
            <ResultsView result={result} />
            <LeadForm />
          </div>
        )}
      </div>
    </div>
  );
}
