import { MODELS } from "@/lib/pricing/registry";
import { newLineId, type FormLine } from "@/lib/form/form-lines";

/**
 * Usage CSV import (browser-only, nothing is uploaded).
 *
 * Column names: the providers do NOT publish the header row of their dashboard CSV exports.
 * What is documented is the field names of their usage APIs (OpenAI: model, num_model_requests,
 * input_tokens, output_tokens, input_cached_tokens; Anthropic: model, uncached_input_tokens,
 * cache_read_input_tokens, output_tokens). We therefore match headers by a list of aliases built
 * from those documented API fields, ignore case and punctuation, and show the user which column
 * was used for what. Anything we cannot match is left for the user to fill in.
 */

export const MAX_CSV_BYTES = 2_000_000;
export const MAX_CSV_ROWS = 50_000;

const ALIASES = {
  model: ["model", "modelname", "modelid", "snapshot", "modelsnapshot"],
  requests: ["numrequests", "nummodelrequests", "requests", "requestcount", "numberofrequests", "apirequests"],
  input: ["inputtokens", "uncachedinputtokens", "prompttokens", "inputuncachedtokens", "nocacheinputtokens"],
  cachedInput: ["inputcachedtokens", "cachedinputtokens", "cachereadinputtokens", "cachereadtokens", "cachedtokens"],
  output: ["outputtokens", "completiontokens", "generatedtokens"],
  date: ["date", "day", "startingat", "starttime", "timestamp", "time", "period", "month", "startdate"],
} as const;
type Field = keyof typeof ALIASES;

export interface ImportResult {
  ok: boolean;
  lines: FormLine[];
  /** Plain-language notes for the user: mapping used, assumptions, unmatched models. */
  notes: string[];
  /** Reason when ok is false. */
  error?: string;
}

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cur);
      cur = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, "");

function mapHeaders(header: string[]): Partial<Record<Field, number>> {
  const out: Partial<Record<Field, number>> = {};
  const normed = header.map(norm);
  for (const field of Object.keys(ALIASES) as Field[]) {
    const idx = normed.findIndex((h) => (ALIASES[field] as readonly string[]).includes(h));
    if (idx >= 0) out[field] = idx;
  }
  return out;
}

/** "claude-sonnet-5-6-20261001" and "anthropic/sonnet-5.6" both normalise to something starting "sonnet-5-6". */
const normModel = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/^[a-z0-9-]+\//, "")
    .replace(/^claude-/, "")
    .replace(/\./g, "-");

const MODEL_TAILS = MODELS.map((m) => ({ id: m.id, tail: normModel(m.id.split("/")[1]) })).sort((a, b) => b.tail.length - a.tail.length);

export function matchModelId(exportName: string): string | null {
  const n = normModel(exportName);
  return MODEL_TAILS.find((m) => n === m.tail || n.startsWith(`${m.tail}-`))?.id ?? null;
}

const DEFAULT_MODEL_ID = (MODELS.find((m) => m.tier === "mid") ?? MODELS[0]).id;

function num(s: string | undefined): number {
  if (!s) return 0;
  const v = Number(s.replace(/[,\s_]/g, ""));
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function parseDay(s: string | undefined): number | null {
  if (!s) return null;
  const t = Date.parse(s.length === 7 ? `${s}-01` : s);
  return Number.isFinite(t) ? Math.floor(t / 86_400_000) : null;
}

const round = (n: number) => Math.max(0, Math.round(n));

export function importUsageCsv(text: string): ImportResult {
  const fail = (error: string): ImportResult => ({ ok: false, lines: [], notes: [], error });
  if (text.length > MAX_CSV_BYTES) return fail("That file is larger than 2 MB. Export a shorter date range and try again.");
  const rows = parseCsv(text);
  if (rows.length < 2) return fail("The file has no data rows.");
  if (rows.length > MAX_CSV_ROWS) return fail(`The file has more than ${MAX_CSV_ROWS.toLocaleString("en-US")} rows. Export a shorter date range.`);
  const cols = mapHeaders(rows[0]);
  if (cols.model === undefined) return fail("We could not find a model column. Expected a header such as “model”. You can fill in the form by hand instead.");
  if (cols.input === undefined && cols.output === undefined) return fail("We could not find token columns (for example “input_tokens” and “output_tokens”).");

  const groups = new Map<string, { requests: number; input: number; cached: number; output: number }>();
  const days: number[] = [];
  for (const r of rows.slice(1)) {
    const name = (r[cols.model] ?? "").trim();
    if (!name) continue;
    const g = groups.get(name) ?? { requests: 0, input: 0, cached: 0, output: 0 };
    g.requests += cols.requests === undefined ? 0 : num(r[cols.requests]);
    g.input += cols.input === undefined ? 0 : num(r[cols.input]);
    g.cached += cols.cachedInput === undefined ? 0 : num(r[cols.cachedInput]);
    g.output += cols.output === undefined ? 0 : num(r[cols.output]);
    groups.set(name, g);
    if (cols.date !== undefined) {
      const d = parseDay(r[cols.date]);
      if (d !== null) days.push(d);
    }
  }
  if (groups.size === 0) return fail("No rows with a model name were found.");

  const notes: string[] = [];
  const used = (Object.keys(cols) as Field[]).map((f) => `${f} ← “${rows[0][cols[f]!].trim()}”`);
  notes.push(`Columns used: ${used.join(", ")}.`);

  let scale = 1;
  if (days.length > 0) {
    const span = Math.max(...days) - Math.min(...days) + 1;
    scale = 30 / span;
    notes.push(`The file covers ${span} day${span === 1 ? "" : "s"}; volumes are scaled to a 30-day month (×${scale.toFixed(2)}).`);
  } else {
    notes.push("No date column found, so the file is treated as one month of usage. Adjust requests per month if it is not.");
  }
  if (cols.requests === undefined) notes.push("The file has no request count, so requests per month and average tokens per request are left blank for you to enter.");

  const unmatched: string[] = [];
  const lines: FormLine[] = [];
  for (const [name, g] of groups) {
    const modelId = matchModelId(name);
    if (!modelId) unmatched.push(name);
    const inferred = new Set<string>(["taskType", "quality"]);
    if (!modelId) inferred.add("modelId");
    const totalIn = g.input + g.cached;
    const requests = g.requests * scale;
    const hasReq = cols.requests !== undefined && g.requests > 0;
    if (g.cached > 0) inferred.add("repeatedPrefixPct");
    lines.push({
      id: newLineId(),
      modelId: modelId ?? DEFAULT_MODEL_ID,
      requestsPerMonth: hasReq ? String(round(requests)) : "",
      avgInputTokens: hasReq ? String(round(totalIn / g.requests)) : "",
      avgOutputTokens: hasReq ? String(round(g.output / g.requests)) : "",
      taskType: "chat",
      quality: "good_enough",
      repeatedPrefixPct: totalIn > 0 ? String(Math.round((g.cached / totalIn) * 100)) : "0",
      batchablePct: "0",
      inferred: [...inferred],
    });
  }
  lines.sort((a, b) => Number(b.requestsPerMonth || 0) - Number(a.requestsPerMonth || 0));
  const capped = lines.slice(0, 50);
  if (lines.length > 50) notes.push(`Only the 50 busiest models were kept (of ${lines.length}).`);
  if (unmatched.length) notes.push(`Not in our price list, so a default model was put in (marked Inferred): ${unmatched.slice(0, 5).join(", ")}${unmatched.length > 5 ? "…" : ""}. Pick the right one.`);
  notes.push("Task type, quality requirement and the 24-hour-wait share are not in a usage export, so they are set to defaults for you to check.");
  return { ok: true, lines: capped, notes };
}
