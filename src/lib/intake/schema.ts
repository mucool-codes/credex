import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/engine/schema";
import { MODELS } from "@/lib/pricing/registry";
import { MAX_INTAKE_LINES } from "./limits";

/** Form field names the model may mark as inferred (guessed rather than stated by the user). */
export const INFERABLE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "repeatedPrefixPct",
  "batchablePct",
] as const;
export type InferableField = (typeof INFERABLE_FIELDS)[number];

const KNOWN_MODEL_IDS = new Set(MODELS.map((m) => m.id));

/**
 * Shape the LLM must return. Strict: extra keys are rejected, ranges mirror the engine schema,
 * and a model id that is not in our pricing registry is rejected (a hallucinated model has no price).
 * Percent fields are 0-100 here because that is how people say them; the form converts later.
 */
export const intakeLineSchema = z.strictObject({
  /** The model name exactly as the user wrote it ("GPT-4", "claude sonet"), or null. Resolved to a listed model in code. */
  namedModel: z.string().max(80).nullable(),
  modelId: z
    .string()
    .max(64)
    .refine((id) => KNOWN_MODEL_IDS.has(id), "unknown model id")
    .nullable(),
  requestsPerMonth: z.number().finite().min(0).max(10_000_000_000),
  avgInputTokens: z.number().finite().min(0).max(2_000_000),
  avgOutputTokens: z.number().finite().min(0).max(1_000_000),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchablePct: z.number().finite().min(0).max(100),
  inferred: z.array(z.enum(INFERABLE_FIELDS)).max(INFERABLE_FIELDS.length),
});

export const intakeOutputSchema = z.strictObject({
  lines: z.array(intakeLineSchema).min(1).max(MAX_INTAKE_LINES),
});

export type IntakeOutput = z.infer<typeof intakeOutputSchema>;
