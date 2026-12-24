import { MAX_LINE_NAME, workloadSchema, type WorkloadLine } from "@/lib/engine/schema";
import { MODELS } from "@/lib/pricing/registry";

/** Form state keeps numbers as strings so users can clear a field while typing. Percent fields are 0-100. */
export interface FormLine {
  id: string;
  /** Optional client or workflow name. Private: shown on your own results only. */
  name?: string;
  modelId: string;
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: WorkloadLine["taskType"];
  quality: WorkloadLine["quality"];
  repeatedPrefixPct: string;
  batchablePct: string;
  /** Set by plain-English intake (later PR): field names whose values were inferred, not stated. */
  inferred?: string[];
}

export const STORAGE_KEY = "tokenwise.workload.v1";

let counter = 0;
export function newLineId(): string {
  counter += 1;
  return `line-${counter}`;
}

export function blankLine(): FormLine {
  return {
    id: newLineId(),
    modelId: MODELS[0].id,
    requestsPerMonth: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    taskType: "chat",
    quality: "good_enough",
    repeatedPrefixPct: "0",
    batchablePct: "0",
  };
}

export type LineErrors = Record<string, string>;

export type ParseOutcome =
  | { ok: true; lines: WorkloadLine[] }
  | { ok: false; errors: Record<string, LineErrors>; general?: string };

const FIELD_FOR_PATH: Record<string, string> = {
  requestsPerMonth: "requestsPerMonth",
  avgInputTokens: "avgInputTokens",
  avgOutputTokens: "avgOutputTokens",
  repeatedPrefixShare: "repeatedPrefixPct",
  batchableShare: "batchablePct",
  modelId: "modelId",
  name: "name",
};

function toNumber(s: string): number {
  const t = s.trim();
  return t === "" ? NaN : Number(t);
}

/** Convert form state to engine input and validate it with the engine's own schema. */
export function parseFormLines(form: FormLine[]): ParseOutcome {
  const candidates = form.map((l) => ({
    id: l.id,
    ...(l.name?.trim() ? { name: l.name.trim() } : {}),
    modelId: l.modelId,
    requestsPerMonth: toNumber(l.requestsPerMonth),
    avgInputTokens: toNumber(l.avgInputTokens),
    avgOutputTokens: toNumber(l.avgOutputTokens),
    taskType: l.taskType,
    quality: l.quality,
    repeatedPrefixShare: toNumber(l.repeatedPrefixPct) / 100,
    batchableShare: toNumber(l.batchablePct) / 100,
  }));
  const res = workloadSchema.safeParse(candidates);
  if (res.success) return { ok: true, lines: res.data };
  const errors: Record<string, LineErrors> = {};
  let general: string | undefined;
  for (const issue of res.error.issues) {
    const [idx, key] = issue.path;
    if (typeof idx === "number" && typeof key === "string") {
      const id = form[idx].id;
      errors[id] ??= {};
      const field = FIELD_FOR_PATH[key] ?? key;
      errors[id][field] = "Enter a valid number in range";
    } else {
      general = issue.message.includes("least") ? "Add at least one line." : "Check the workload: too many lines or invalid data.";
    }
  }
  return { ok: false, errors, general };
}

/** Load saved form state, keeping only lines that look structurally valid and reference known models. */
export function loadSaved(raw: string | null): FormLine[] | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data) || data.length === 0 || data.length > 50) return null;
    const known = new Set(MODELS.map((m) => m.id));
    const out: FormLine[] = [];
    for (const d of data) {
      if (!d || typeof d !== "object") return null;
      const l = d as Record<string, unknown>;
      const strs = ["id", "modelId", "requestsPerMonth", "avgInputTokens", "avgOutputTokens", "taskType", "quality", "repeatedPrefixPct", "batchablePct"];
      if (!strs.every((k) => typeof l[k] === "string")) return null;
      if (!known.has(l.modelId as string)) return null;
      if (l.name !== undefined && !(typeof l.name === "string" && l.name.length <= MAX_LINE_NAME)) delete l.name;
      if (l.inferred !== undefined && !(Array.isArray(l.inferred) && l.inferred.every((x) => typeof x === "string"))) delete l.inferred;
      out.push(l as unknown as FormLine);
    }
    // Re-number so ids from a past session cannot collide with new ones.
    out.forEach((l, i) => (l.id = `line-${i + 1}`));
    counter = Math.max(counter, out.length);
    return out;
  } catch {
    return null;
  }
}
