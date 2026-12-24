import { MODELS } from "@/lib/pricing/registry";
import type { ModelPrice, ProviderId, Tier } from "@/lib/pricing/types";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]/g, "");

export interface ModelMatch {
  modelId: string | null;
  /** true when the match is a guess (older, unlisted or vague name) and the visitor must check it. */
  inferred: boolean;
}

/** The user wrote exactly a listed model (by its name or the tail of its id). */
function exactMatch(named: string): ModelPrice | undefined {
  const n = norm(named);
  if (n.length < 4) return undefined;
  return MODELS.find((m) => {
    const tail = norm(m.id.split("/")[1] ?? m.id);
    // Short tails like "5-flash" would match inside other providers' names ("gemini-1.5-flash"), so only long ones count.
    return n.includes(norm(m.name.replace(/\(.*\)/, ""))) || (tail.length >= 8 && n.includes(tail));
  });
}

const PROVIDER_WORDS: [ProviderId, RegExp][] = [
  ["anthropic", /claude|sonnet|opus|haiku|fable|anthropic/],
  ["openai", /gpt|openai|chatgpt|\bo[134]\b|davinci/],
  ["google", /gemini|google|palm|bard/],
  ["mistral", /mistral|mixtral|codestral/],
  ["deepseek", /deepseek/],
  ["groq", /llama|groq|together|oss/],
];

/** Class keywords. Order matters: "gpt-4o-mini" must read as small, not mid. */
const TIER_WORDS: [Tier, RegExp][] = [
  ["small", /\bmini\b|\bnano\b|\blite\b|haiku|\bsmall\b|\btiny\b|\b(1|3|7|8)b\b|instant|turbo-?lite/],
  ["mid", /sonnet|flash|4o|turbo|medium|3\.5|\b70b\b/],
  ["flagship", /opus|fable|ultra|\bpro\b|gpt-?[345]\b|gpt-?4(?![o.])|\bo[13]\b|large|405b|maverick/],
];

/**
 * Decide which listed model a user's wording refers to, deterministically.
 * - Exactly a listed model: use it, not inferred.
 * - An older or unlisted name ("GPT-4", "GPT-5", "Claude 3 Opus", "Gemini 1.5 Pro"): the listed model of
 *   the same provider and class, marked inferred, because its price may differ from what they pay.
 * - Provider known but class unclear: that provider's mid-tier model, inferred.
 * - No provider recognised, or nothing named: null (the visitor chooses), inferred.
 * We never trust the LLM's own pick of a "similar" model: it once mapped "GPT-5" to a small model.
 */
export function matchModel(namedModel: string | null): ModelMatch {
  if (!namedModel || namedModel.trim() === "") return { modelId: null, inferred: true };
  const exact = exactMatch(namedModel);
  if (exact) return { modelId: exact.id, inferred: false };

  const text = namedModel.toLowerCase();
  const provider = PROVIDER_WORDS.find(([, re]) => re.test(text))?.[0];
  if (!provider) return { modelId: null, inferred: true };
  const pool = MODELS.filter((m) => m.provider === provider);

  // A family word picks a specific model (Anthropic: sonnet/opus/haiku/fable).
  const family = pool.find((m) => {
    const w = m.name.toLowerCase().split(/\s+/).find((x) => /^(sonnet|opus|haiku|fable)$/.test(x));
    return w && text.includes(w);
  });
  if (family) return { modelId: family.id, inferred: true };

  const tier = TIER_WORDS.find(([, re]) => re.test(text))?.[0] ?? "mid";
  const pick = pool.find((m) => m.tier === tier) ?? pool.find((m) => m.tier === "mid") ?? pool[0];
  return { modelId: pick?.id ?? null, inferred: true };
}
