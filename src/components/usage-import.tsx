"use client";

import { useState } from "react";
import { FileUp } from "lucide-react";
import type { FormLine } from "@/lib/form/form-lines";
import { importUsageCsv, MAX_CSV_BYTES } from "@/lib/import/usage-csv";

interface Props {
  /** Receives imported lines. The user reviews them; nothing is calculated here. */
  onImported: (lines: FormLine[]) => void;
}

export function UsageImport({ onImported }: Props) {
  const [message, setMessage] = useState<{ ok: boolean; text: string; notes: string[] }>();

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_CSV_BYTES) {
      setMessage({ ok: false, text: "That file is larger than 2 MB. Export a shorter date range and try again.", notes: [] });
      return;
    }
    const res = importUsageCsv(await file.text());
    if (res.ok) {
      onImported(res.lines);
      setMessage({ ok: true, text: `Imported ${res.lines.length} line${res.lines.length === 1 ? "" : "s"} into the form below. Check them, then press Calculate.`, notes: res.notes });
    } else {
      setMessage({ ok: false, text: res.error ?? "Could not read that file.", notes: [] });
    }
  }

  return (
    <section aria-labelledby="import-heading" className="rounded-xl border border-neutral-200 bg-white p-4">
      <h2 id="import-heading" className="flex items-center gap-2 text-base font-semibold">
        <FileUp aria-hidden className="size-4" /> Or import a usage CSV
      </h2>
      <p className="mt-1 text-sm text-neutral-700">
        Export usage from the OpenAI or Anthropic console and drop it here. The file is read in your browser and is never uploaded. Task type and quality are not in an
        export, so you fill those in.
      </p>
      <label htmlFor="usage-csv" className="mt-3 block text-sm font-medium">
        Usage CSV file
      </label>
      <input
        id="usage-csv"
        type="file"
        accept=".csv,text/csv"
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
        className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border file:border-neutral-300 file:bg-white file:px-3 file:py-1.5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700"
      />
      {message && (
        <div role="status" className={`mt-3 rounded-md p-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
          <p>{message.text}</p>
          {message.notes.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {message.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
