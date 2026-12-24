"use client";

import { useEffect, useRef, useState } from "react";
import { WorkloadForm } from "@/components/workload-form";
import { IntakePanel } from "@/components/intake-panel";
import { UsageImport } from "@/components/usage-import";
import { ResultsView } from "@/components/results-view";
import { LeadForm } from "@/components/lead-form";
import { WhatIf } from "@/components/what-if";
import { ShareBar } from "@/components/share-bar";
import { stripNames } from "@/lib/by-name";
import { calculateWorkload, type WorkloadLine, type WorkloadResult } from "@/lib/engine";
import { blankLine, loadSaved, parseFormLines, STORAGE_KEY, type FormLine, type LineErrors } from "@/lib/form/form-lines";

export function Calculator() {
  const [lines, setLines] = useState<FormLine[]>(() => [blankLine()]);
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [general, setGeneral] = useState<string>();
  const [result, setResult] = useState<WorkloadResult | null>(null);
  const [loaded, setLoaded] = useState(false);
  // The public report is created once per result, the first time it is needed (share or email).
  const reportRef = useRef<{ lines: WorkloadLine[]; promise: Promise<string | null> } | null>(null);
  const [calculated, setCalculated] = useState<WorkloadLine[]>([]);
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

  function getReportId(): Promise<string | null> {
    if (!reportRef.current || reportRef.current.lines !== calculated) {
      const promise = fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: stripNames(calculated) }),
      })
        .then(async (res) => ((await res.json()) as { ok?: boolean; id?: string }))
        .then((d) => (d.ok && d.id ? d.id : null))
        .catch(() => null);
      reportRef.current = { lines: calculated, promise };
      // Do not cache a failure: the next click should try again.
      void promise.then((id) => {
        if (id === null) reportRef.current = null;
      });
    }
    return reportRef.current.promise;
  }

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
      setCalculated(parsed.lines);
      reportRef.current = null;
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setGeneral("Something went wrong while calculating. Please check your inputs and try again.");
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <IntakePanel
          onExtracted={(l) => {
            setLines(l);
            setResult(null);
            setErrors({});
            setGeneral(undefined);
          }}
        />
        <UsageImport
          onImported={(l) => {
            setLines(l);
            setResult(null);
            setErrors({});
            setGeneral(undefined);
          }}
        />
      </div>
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
      <div ref={resultsRef} tabIndex={-1} className="scroll-mt-24 outline-none">
        {result && (
          <div className="space-y-8">
            <ResultsView result={result} lineNames={calculated.map((l) => l.name)} />
            <WhatIf lines={calculated} />
            <ShareBar getReportId={getReportId} />
            <LeadForm getReportId={getReportId} />
          </div>
        )}
      </div>
    </div>
  );
}
