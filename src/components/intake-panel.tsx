"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FormLine } from "@/lib/form/form-lines";
import { MAX_INTAKE_CHARS } from "@/lib/intake/limits";

interface Props {
  /** Receives lines extracted by the AI. The user must review them; nothing is calculated here. */
  onExtracted: (lines: FormLine[]) => void;
}

export function IntakePanel({ onExtracted }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "fallback"; text: string }>();

  async function run() {
    setBusy(true);
    setMessage(undefined);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as { ok?: boolean; lines?: FormLine[]; message?: string };
      if (data.ok && Array.isArray(data.lines)) {
        onExtracted(data.lines);
        setMessage({ kind: "ok", text: "Filled in the form below. Fields marked “Inferred” are our estimates: please check them, then press Calculate." });
      } else {
        setMessage({ kind: "fallback", text: data.message ?? "The AI helper is unavailable. You can fill in the form by hand below." });
      }
    } catch {
      setMessage({ kind: "fallback", text: "The AI helper is unavailable. You can fill in the form by hand below." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="intake-heading" className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
      <h2 id="intake-heading" className="text-base font-semibold">
        Or describe your usage in plain English
      </h2>
      <p className="mt-1 text-sm text-neutral-700">
        For example: “Our support bot on GPT-6.2 Sol handles about 40,000 chats a month. Most can wait a day for the summary step.” You review everything before any
        cost is calculated. Optional: the form below works without AI.
      </p>
      <label htmlFor="intake-text" className="mt-3 block text-sm font-medium">
        Your usage
      </label>
      <textarea
        id="intake-text"
        value={text}
        maxLength={MAX_INTAKE_CHARS}
        rows={4}
        onChange={(e) => setText(e.target.value)}
        className="mt-1 w-full rounded-md border border-neutral-300 bg-white p-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={run} disabled={busy || text.trim() === ""}>
          <Sparkles className="size-4" aria-hidden="true" /> {busy ? "Reading…" : "Fill in the form for me"}
        </Button>
        <span className="text-xs text-neutral-600">
          {text.length}/{MAX_INTAKE_CHARS} characters. Your text is sent to an AI model to extract the numbers; don&apos;t include secrets.
        </span>
      </div>
      <p role="status" aria-live="polite" className={`mt-2 text-sm ${message?.kind === "fallback" ? "text-amber-800" : "text-emerald-800"}`}>
        {message?.text}
      </p>
    </section>
  );
}
