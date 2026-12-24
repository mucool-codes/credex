import { MODELS } from "@/lib/pricing/registry";
import { newLineId, type FormLine } from "@/lib/form/form-lines";
import type { IntakeOutput } from "./schema";

/** Default model shown when the user did not name one. It is always marked as inferred. */
const DEFAULT_MODEL_ID = (MODELS.find((m) => m.tier === "mid") ?? MODELS[0]).id;

/**
 * Turn validated intake output into editable form lines. Nothing is calculated here:
 * the user reviews and edits the lines, and costs are only computed when they press the button.
 * A missing model is filled with a default and always marked inferred.
 */
export function intakeToFormLines(out: IntakeOutput): FormLine[] {
  return out.lines.map((l) => {
    const inferred = new Set<string>(l.inferred);
    if (l.modelId === null) inferred.add("modelId");
    return {
      id: newLineId(),
      modelId: l.modelId ?? DEFAULT_MODEL_ID,
      requestsPerMonth: String(l.requestsPerMonth),
      avgInputTokens: String(l.avgInputTokens),
      avgOutputTokens: String(l.avgOutputTokens),
      taskType: l.taskType,
      quality: l.quality,
      repeatedPrefixPct: String(l.repeatedPrefixPct),
      batchablePct: String(l.batchablePct),
      inferred: [...inferred],
    };
  });
}
