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
    <section id="intake" aria-labelledby="intake-heading" className="reveal relative scroll-mt-28 overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-[0_24px_50px_-24px_rgb(20_26_51/0.7)] sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-signal/60 blur-3xl" />
      <div className="relative">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#b9c6ff]">
          <Sparkles className="size-4" aria-hidden="true" /> Fastest way in
        </p>
        <h2 id="intake-heading" className="mt-2 text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
          Describe your usage in plain English
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#c9d1ee]">
          For example: “Our support bot on GPT-6.2 Sol handles about 40,000 chats a month. Most can wait a day for the summary step.” You review everything before any
          cost is calculated. Optional: the form below works without AI.
        </p>
        <label htmlFor="intake-text" className="mt-5 block text-sm font-semibold">
          Your usage
        </label>
        <textarea
          id="intake-text"
          value={text}
          maxLength={MAX_INTAKE_CHARS}
          rows={4}
          onChange={(e) => setText(e.target.value)}
          className="mt-1.5 w-full resize-y rounded-2xl border border-white/20 bg-white p-4 text-sm text-ink placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-signal/60"
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="button" variant="light" onClick={run} disabled={busy || text.trim() === ""}>
            <Sparkles className="size-4" aria-hidden="true" /> {busy ? "Reading…" : "Fill in the form for me"}
          </Button>
          <span className="text-xs text-[#c9d1ee]">
            {text.length}/{MAX_INTAKE_CHARS} characters. Your text is sent to an AI model to extract the numbers; don&apos;t include secrets.
          </span>
        </div>
        <p role="status" aria-live="polite" className={`mt-3 text-sm font-medium ${message?.kind === "fallback" ? "text-[#ffd98a]" : "text-[#9fe8b4]"}`}>
          {message?.text}
        </p>
      </div>
    </section>
  );
}
