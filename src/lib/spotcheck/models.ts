import { getModel } from "@/lib/pricing/registry";
import type { ModelPrice } from "@/lib/pricing/types";

/**
 * Registry id to OpenRouter model slug. Only slugs we can name with confidence are built in.
 * Anything else comes from the SPOTCHECK_SLUGS env var (JSON object, registry id to slug), so a
 * wrong or missing slug can never silently route to a different model: an unmapped model is
 * reported as "unavailable".
 */
const BUILT_IN_SLUGS: Record<string, string> = {
  "groq/gpt-oss-120b": "openai/gpt-oss-120b",
  "groq/gpt-oss-20b": "openai/gpt-oss-20b",
};

export function resolveSlug(modelId: string, envJson: string | undefined = process.env.SPOTCHECK_SLUGS): string | null {
  let fromEnv: Record<string, unknown> = {};
  if (envJson?.trim()) {
    try {
      const parsed: unknown = JSON.parse(envJson);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) fromEnv = parsed as Record<string, unknown>;
    } catch {
      // A broken env value is treated as "no overrides".
    }
  }
  const slug = fromEnv[modelId] ?? BUILT_IN_SLUGS[modelId];
  return typeof slug === "string" && /^[a-z0-9][\w.\-]*\/[\w.\-:]+$/i.test(slug.trim()) ? slug.trim() : null;
}

export function lookupModel(id: unknown): ModelPrice | null {
  return typeof id === "string" ? (getModel(id) ?? null) : null;
}
