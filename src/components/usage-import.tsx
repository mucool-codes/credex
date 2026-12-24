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
    <section aria-labelledby="import-heading" className="reveal card flex flex-col p-6">
      <h2 id="import-heading" className="flex items-center gap-2 text-lg font-bold tracking-tight">
        <FileUp aria-hidden className="size-5 text-signal" /> Or import a usage CSV
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Export usage from the OpenAI or Anthropic console and drop it here. The file is read in your browser and is never uploaded. Task type and quality are not in an
        export, so you fill those in.
      </p>
      <label htmlFor="usage-csv" className="mt-4 block text-sm font-semibold">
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
        className="mt-1.5 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-signal-soft file:px-4 file:py-2 file:font-semibold file:text-signal hover:file:bg-[#cbd5ff]"
      />
      {message && (
        <div role="status" className={`mt-3 rounded-xl p-3 text-sm ${message.ok ? "bg-good-soft text-good" : "bg-warn-soft text-warn"}`}>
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
