import { MODELS } from "@/lib/pricing/registry";
import { newLineId, type FormLine } from "@/lib/form/form-lines";
import { matchModel } from "./model-match";
import type { IntakeOutput } from "./schema";

/** Default model shown when the user did not name one. It is always marked as inferred. */
const DEFAULT_MODEL_ID = (MODELS.find((m) => m.tier === "mid") ?? MODELS[0]).id;

/**
 * Fallback token estimates by task type, used only when the model returns 0 tokens for a line that has
 * requests. These are our own rough assumptions, not benchmarks. A zero would make that line cost nothing
 * and silently understate the bill, so we replace it with a visible estimate and mark the field inferred.
 */
export const FALLBACK_TOKENS: Record<IntakeOutput["lines"][number]["taskType"], { input: number; output: number }> = {
  chat: { input: 1000, output: 300 },
  classification_extraction: { input: 300, output: 20 },
  summarisation: { input: 3000, output: 400 },
  code_generation: { input: 1500, output: 600 },
  rag_qa: { input: 2500, output: 250 },
  agentic: { input: 3000, output: 800 },
};

/**
 * Turn validated intake output into editable form lines. Nothing is calculated here:
 * the user reviews and edits the lines, and costs are only computed when they press the button.
 * The model is resolved in code from the user's own wording (see model-match.ts), never from the LLM's pick;
 * anything that is not an exact listed model is marked inferred, and no match falls back to a default.
 */
export function intakeToFormLines(out: IntakeOutput): FormLine[] {
  return out.lines.map((l) => {
    const inferred = new Set<string>(l.inferred);
    const match = matchModel(l.namedModel);
    if (match.inferred || !match.modelId) inferred.add("modelId");
    else inferred.delete("modelId");
    let inTok = l.avgInputTokens;
    let outTok = l.avgOutputTokens;
    if (l.requestsPerMonth > 0) {
      if (inTok === 0) {
        inTok = FALLBACK_TOKENS[l.taskType].input;
        inferred.add("avgInputTokens");
      }
      if (outTok === 0) {
        outTok = FALLBACK_TOKENS[l.taskType].output;
        inferred.add("avgOutputTokens");
      }
    }
    return {
      id: newLineId(),
      modelId: match.modelId ?? DEFAULT_MODEL_ID,
      requestsPerMonth: String(l.requestsPerMonth),
      avgInputTokens: String(inTok),
      avgOutputTokens: String(outTok),
      taskType: l.taskType,
      quality: l.quality,
      repeatedPrefixPct: String(l.repeatedPrefixPct),
      batchablePct: String(l.batchablePct),
      inferred: [...inferred],
    };
  });
}
