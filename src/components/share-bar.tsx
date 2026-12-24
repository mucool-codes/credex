"use client";

import { useState } from "react";

/** Creates the public link on demand. The link holds workload numbers only, never contact details. */
export function ShareBar({ getReportId }: { getReportId: () => Promise<string | null> }) {
  const [url, setUrl] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);

  async function create() {
    setBusy(true);
    setError(undefined);
    const id = await getReportId();
    setBusy(false);
    if (id) setUrl(`${window.location.origin}/r/${id}`);
    else setError("Sharing is not available right now. Your results are still on this page.");
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5">
      <h2 className="text-lg font-semibold">Share this report</h2>
      <p className="mt-1 text-sm text-neutral-700">Anyone with the link can see these numbers. Your email and company are never included.</p>
      {url ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="share-url" className="sr-only">
            Public report link
          </label>
          <input
            id="share-url"
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            className="h-10 flex-1 rounded-md border border-neutral-400 px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          />
          <button
            type="button"
            onClick={copy}
            className="h-10 rounded-md border border-neutral-400 px-4 text-sm font-medium hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={create}
          disabled={busy}
          className="mt-3 h-10 rounded-md bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60"
        >
          {busy ? "Creating link…" : "Create public link"}
        </button>
      )}
      <p role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
