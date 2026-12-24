import { MAX_REPLY_CHARS, SPOTCHECK_MAX_OUTPUT_TOKENS, SPOTCHECK_TIMEOUT_MS } from "./limits";

export type ModelAnswer =
  | { status: "ok"; text: string; costUsd?: number; latencyMs: number }
  | { status: "unavailable"; reason: "no_credits" | "not_configured" | "not_mapped" | "model_unavailable" | "timeout" | "error"; /** True when the provider may have billed us. */ mayHaveSpent: boolean };

export type AskModel = (slug: string, prompt: string) => Promise<ModelAnswer>;

/**
 * One chat call to one named model through OpenRouter. It never substitutes another model:
 * fallbacks are switched off, and if the provider reports serving a different model than the
 * one asked for, the answer is thrown away and reported as unavailable.
 */
export function createAsk(env: { OPENROUTER_API_KEY?: string }, fetchImpl: typeof fetch = fetch): AskModel | null {
  const key = env.OPENROUTER_API_KEY?.trim();
  if (!key) return null;
  return async (slug, prompt) => {
    const started = Date.now();
    let res: Response;
    try {
      res = await fetchImpl("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: slug,
          messages: [{ role: "user", content: prompt }],
          max_tokens: SPOTCHECK_MAX_OUTPUT_TOKENS,
          provider: { allow_fallbacks: false },
          usage: { include: true },
        }),
        signal: AbortSignal.timeout(SPOTCHECK_TIMEOUT_MS),
      });
    } catch (e) {
      const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      return { status: "unavailable", reason: timedOut ? "timeout" : "error", mayHaveSpent: true };
    }
    if (!res.ok) {
      // Log only the status: bodies can echo request details.
      console.error(`[spotcheck] provider status ${res.status} for ${slug}`);
      if (res.status === 402) return { status: "unavailable", reason: "no_credits", mayHaveSpent: false };
      if (res.status === 404 || res.status === 400) return { status: "unavailable", reason: "model_unavailable", mayHaveSpent: false };
      return { status: "unavailable", reason: "error", mayHaveSpent: res.status >= 500 };
    }
    let data: { model?: unknown; choices?: { message?: { content?: unknown } }[]; usage?: { cost?: unknown } };
    try {
      data = (await res.json()) as typeof data;
    } catch {
      return { status: "unavailable", reason: "error", mayHaveSpent: true };
    }
    const cost = typeof data.usage?.cost === "number" && Number.isFinite(data.usage.cost) ? data.usage.cost : undefined;
    const served = typeof data.model === "string" ? data.model : "";
    const content = data.choices?.[0]?.message?.content;
    // The served model id may carry a date or variant suffix, so compare on the slug as a prefix.
    if (served && !served.toLowerCase().startsWith(slug.toLowerCase().split(":")[0])) {
      return { status: "unavailable", reason: "model_unavailable", mayHaveSpent: true };
    }
    if (typeof content !== "string" || content.trim() === "") return { status: "unavailable", reason: "error", mayHaveSpent: true };
    return { status: "ok", text: content.slice(0, MAX_REPLY_CHARS), costUsd: cost, latencyMs: Date.now() - started };
  };
}
