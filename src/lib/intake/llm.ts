import { LLM_MAX_OUTPUT_TOKENS, LLM_TIMEOUT_MS } from "./limits";

export interface LlmReply {
  content: string;
  /** Cost reported by the provider in USD, when available. */
  costUsd?: number;
}

export type LlmCall = (system: string, user: string) => Promise<LlmReply>;

/** Thrown for any provider-side problem; the caller turns it into the manual-form fallback. */
export class LlmError extends Error {}

/** Server-side OpenRouter call with a hard timeout. Returns null when the key or model is not configured. */
export function createOpenRouterCall(env: { OPENROUTER_API_KEY?: string; OPENROUTER_MODEL?: string }, fetchImpl: typeof fetch = fetch): LlmCall | null {
  const key = env.OPENROUTER_API_KEY;
  const model = env.OPENROUTER_MODEL;
  if (!key || !model) return null;
  return async (system, user) => {
    let res: Response;
    try {
      res = await fetchImpl("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          temperature: 0,
          max_tokens: LLM_MAX_OUTPUT_TOKENS,
          response_format: { type: "json_object" },
          usage: { include: true },
        }),
        signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
      });
    } catch {
      throw new LlmError("network or timeout");
    }
    if (!res.ok) throw new LlmError(`provider status ${res.status}`);
    let data: unknown;
    try {
      data = await res.json();
    } catch {
      throw new LlmError("provider returned non-JSON");
    }
    const d = data as { choices?: { message?: { content?: unknown } }[]; usage?: { cost?: unknown } };
    const content = d.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new LlmError("no content");
    const cost = typeof d.usage?.cost === "number" && Number.isFinite(d.usage.cost) ? d.usage.cost : undefined;
    return { content, costUsd: cost };
  };
}
