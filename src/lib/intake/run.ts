import type { FormLine } from "@/lib/form/form-lines";
import type { IntakeGuard } from "./guard";
import { ESTIMATED_CALL_USD, MAX_INTAKE_CHARS } from "./limits";
import type { LlmCall } from "./llm";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";
import { intakeOutputSchema, type IntakeOutput } from "./schema";
import { intakeToFormLines } from "./to-form";

export type IntakeFailure = "empty" | "too_long" | "rate_limited" | "limiter_unavailable" | "cap_reached" | "not_configured" | "llm_error" | "invalid_output";

export type IntakeResult = { ok: true; lines: FormLine[] } | { ok: false; reason: IntakeFailure; message: string; retryAfterSec?: number };

const MANUAL = "You can fill in the form by hand below; everything else works without AI.";

const MESSAGES: Record<IntakeFailure, string> = {
  empty: "Describe your usage in a sentence or two first.",
  too_long: `That is too long. Keep it under ${MAX_INTAKE_CHARS} characters, or fill in the form by hand.`,
  rate_limited: `You have used the AI helper a lot in a short time. ${MANUAL}`,
  limiter_unavailable: `The AI helper is unavailable right now. ${MANUAL}`,
  cap_reached: `The AI helper has reached its daily limit. ${MANUAL}`,
  not_configured: `The AI helper is switched off right now. ${MANUAL}`,
  llm_error: `The AI helper did not answer in time. ${MANUAL}`,
  invalid_output: `The AI helper's answer did not look right, so we ignored it. ${MANUAL}`,
};

function fail(reason: IntakeFailure, retryAfterSec?: number): IntakeResult {
  return { ok: false, reason, message: MESSAGES[reason], retryAfterSec };
}

/** Parse the model's reply. Tolerates a code fence, nothing else. Returns null if it fails the schema. */
export function parseIntakeReply(content: string): IntakeOutput | null {
  const trimmed = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let json: unknown;
  try {
    json = JSON.parse(trimmed);
  } catch {
    return null;
  }
  const res = intakeOutputSchema.safeParse(json);
  return res.success ? res.data : null;
}

export interface IntakeDeps {
  guard: IntakeGuard;
  /** null when the key or model is not configured. */
  llm: LlmCall | null;
}

/**
 * Order matters: validate the text, rate limit, check configuration, reserve spend against the
 * daily cap, then call the model. Every failure returns the manual-form fallback, never an error page.
 */
export async function runIntake(text: unknown, ip: string, deps: IntakeDeps): Promise<IntakeResult> {
  if (typeof text !== "string" || text.trim() === "") return fail("empty");
  if (text.length > MAX_INTAKE_CHARS) return fail("too_long");

  try {
    const rl = await deps.guard.checkRateLimit("intake", ip);
    if (!rl.allowed) {
      // Fail closed either way, but tell the visitor the truth: an outage is not their fault.
      return rl.reason === "unavailable" ? fail("limiter_unavailable") : fail("rate_limited", rl.retryAfterSec);
    }
    if (!deps.llm) return fail("not_configured");
    const spend = await deps.guard.reserveLlmSpend(ESTIMATED_CALL_USD);
    if (!spend.allowed || !spend.reservationId) return fail("cap_reached");

    let actual = ESTIMATED_CALL_USD; // if the call dies we cannot know the cost, so keep the reservation
    try {
      const reply = await deps.llm(buildSystemPrompt(), buildUserPrompt(text));
      if (reply.costUsd !== undefined) actual = reply.costUsd;
      const parsed = parseIntakeReply(reply.content);
      if (!parsed) {
        // Log only the shape, never the content: it may echo the visitor's text.
        console.error(`[intake] model reply failed schema validation (${reply.content.length} chars, starts with "${reply.content.trimStart().slice(0, 1)}")`);
        return fail("invalid_output");
      }
      return { ok: true, lines: intakeToFormLines(parsed) };
    } catch (e) {
      console.error("[intake] LLM call failed:", e instanceof Error ? e.message : "unknown error");
      return fail("llm_error");
    } finally {
      await deps.guard.settleLlmSpend(spend.reservationId, actual).catch(() => {});
    }
  } catch (e) {
    console.error("[intake] guard error, failing closed:", e instanceof Error ? e.message : "unknown error");
    // Guard errors (for example the database is down) fail closed.
    return fail("cap_reached");
  }
}
