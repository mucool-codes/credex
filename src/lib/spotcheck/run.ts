import type { IntakeGuard } from "@/lib/intake/guard";
import type { AskModel, ModelAnswer } from "./call";
import { estimateCallUsd } from "./cost";
import { MAX_SPOTCHECK_CHARS } from "./limits";
import { lookupModel, resolveSlug } from "./models";

export type SpotcheckFailure = "invalid" | "too_long" | "same_model" | "rate_limited" | "cap_reached" | "not_configured";

export interface Answered {
  modelId: string;
  modelName: string;
  answer: ModelAnswer;
}

export type SpotcheckResult =
  | { ok: true; current: Answered; recommended: Answered }
  | { ok: false; reason: SpotcheckFailure; message: string; retryAfterSec?: number };

const MESSAGES: Record<SpotcheckFailure, string> = {
  invalid: "Paste a prompt and pick two different models from your results.",
  too_long: "That prompt is too long for the spot-check. Please shorten it.",
  same_model: "Your current model is already the recommended one, so there is nothing to compare.",
  rate_limited: "You have used the spot-check a few times already. Please try again a little later.",
  cap_reached: "The spot-check is paused for today to keep our costs bounded. Your cost report above is unaffected.",
  not_configured: "The live spot-check is switched off right now. Your cost report above is unaffected.",
};

function fail(reason: SpotcheckFailure, retryAfterSec?: number): SpotcheckResult {
  return { ok: false, reason, message: MESSAGES[reason], retryAfterSec };
}

export interface SpotcheckDeps {
  guard: IntakeGuard;
  /** null when the OpenRouter key is not configured. */
  ask: AskModel | null;
  slugFor?: (modelId: string) => string | null;
}

/**
 * Order matters: validate, rate limit, check configuration, reserve spend for both calls from the
 * models' real prices, then call both. The prompt is never logged or stored. The reservation is
 * always settled, to the provider's reported cost where we have it.
 */
export async function runSpotcheck(input: { prompt: unknown; currentModelId: unknown; recommendedModelId: unknown }, ip: string, deps: SpotcheckDeps): Promise<SpotcheckResult> {
  const { prompt } = input;
  const current = lookupModel(input.currentModelId);
  const recommended = lookupModel(input.recommendedModelId);
  if (typeof prompt !== "string" || prompt.trim() === "" || !current || !recommended) return fail("invalid");
  if (prompt.length > MAX_SPOTCHECK_CHARS) return fail("too_long");
  if (current.id === recommended.id) return fail("same_model");

  try {
    const rl = await deps.guard.checkRateLimit("spotcheck", ip);
    if (!rl.allowed) return fail("rate_limited", rl.retryAfterSec);
    if (!deps.ask) return fail("not_configured");

    const slugFor = deps.slugFor ?? resolveSlug;
    const targets = [current, recommended].map((m) => ({ model: m, slug: slugFor(m.id) }));
    // Models with no known slug are never called, so they are not reserved either.
    const estimates = targets.map((t) => (t.slug ? estimateCallUsd(t.model, prompt.length) : 0));
    const spend = await deps.guard.reserveLlmSpend(estimates[0] + estimates[1]);
    if (!spend.allowed || !spend.reservationId) return fail("cap_reached");

    let actual = estimates[0] + estimates[1];
    try {
      const answers = await Promise.all(
        targets.map(async (t, i): Promise<{ answer: ModelAnswer; spent: number }> => {
          if (!t.slug) return { answer: { status: "unavailable", reason: "not_mapped", mayHaveSpent: false }, spent: 0 };
          const answer = await deps.ask!(t.slug, prompt);
          if (answer.status === "ok") return { answer, spent: answer.costUsd ?? estimates[i] };
          return { answer, spent: answer.mayHaveSpent ? estimates[i] : 0 };
        }),
      );
      actual = answers[0].spent + answers[1].spent;
      return {
        ok: true,
        current: { modelId: current.id, modelName: current.name, answer: answers[0].answer },
        recommended: { modelId: recommended.id, modelName: recommended.name, answer: answers[1].answer },
      };
    } finally {
      await deps.guard.settleLlmSpend(spend.reservationId, actual).catch(() => {});
    }
  } catch {
    // Guard errors (for example the database is down) fail closed.
    return fail("cap_reached");
  }
}
