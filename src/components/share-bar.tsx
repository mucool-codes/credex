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
    <div className="reveal card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="sm:max-w-sm">
      <h2 className="text-xl font-bold tracking-tight">Share this report</h2>
      <p className="mt-1 text-sm text-muted-foreground">Anyone with the link can see these numbers. Your email and company are never included.</p>
      </div>
      {url ? (
        <div className="flex flex-1 flex-col gap-2 sm:max-w-md sm:flex-row">
          <label htmlFor="share-url" className="sr-only">
            Public report link
          </label>
          <input
            id="share-url"
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            className="field flex-1"
          />
          <button
            type="button"
            onClick={copy}
            className="btn btn-primary h-11 px-5"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={create}
          disabled={busy}
          className="btn btn-primary h-11 shrink-0 px-6"
        >
          {busy ? "Creating link…" : "Create public link"}
        </button>
      )}
      <p role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
