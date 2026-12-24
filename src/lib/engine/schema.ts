import { z } from "zod";

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = ["frontier", "good_enough", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const MAX_LINE_NAME = 60;

/** One line of a workload. Strict: unknown keys are rejected. Bounds stop absurd or abusive values. */
export const workloadLineSchema = z
  .object({
    id: z.string().min(1).max(64),
    /** Optional private label (client or workflow). Never used by the maths and never stored with a public report. */
    name: z.string().trim().min(1).max(MAX_LINE_NAME).optional(),
    modelId: z.string().min(1).max(64),
    requestsPerMonth: z.number().finite().min(0).max(10_000_000_000),
    avgInputTokens: z.number().finite().min(0).max(2_000_000),
    avgOutputTokens: z.number().finite().min(0).max(1_000_000),
    taskType: z.enum(TASK_TYPES),
    quality: z.enum(QUALITY_REQUIREMENTS),
    /** Share (0-1) of input tokens that are an identical repeated prefix (system prompt, documents). */
    repeatedPrefixShare: z.number().finite().min(0).max(1),
    /** Share (0-1) of requests that can wait up to 24 hours. */
    batchableShare: z.number().finite().min(0).max(1),
  })
  .strict();

export type WorkloadLine = z.infer<typeof workloadLineSchema>;

export const workloadSchema = z.array(workloadLineSchema).min(1).max(50);
