import { LLM_MAX_OUTPUT_TOKENS, LLM_TIMEOUT_MS } from "./limits";

export interface LlmReply {
  content: string;
  /** Cost reported by the provider in USD, when available. */
  costUsd?: number;
}

export type LlmCall = (system: string, user: string) => Promise<LlmReply>;

/** Thrown for any provider-side problem; the caller turns it into the manual-form fallback. */
export class LlmError extends Error {
  constructor(
    message: string,
    /** HTTP status when the provider answered. */
    readonly status?: number,
  ) {
    super(message);
  }
}

/** Short, safe description of a failure for server logs: never includes the key or the visitor's text. */
function describe(e: unknown): string {
  if (e instanceof Error) return `${e.name}: ${e.message}${e.cause instanceof Error ? ` (cause ${e.cause.name}: ${e.cause.message})` : ""}`.slice(0, 300);
  return "non-error thrown";
}

/** Describes a key without revealing it: length, the generic "sk-or-" prefix check, and any characters that should not be there. */
export function keyShape(key: string): string {
  const odd = /[^A-Za-z0-9_-]/.test(key);
  return `length ${key.length}, starts with sk-or-: ${key.startsWith("sk-or-")}, unexpected characters: ${odd}`;
}

/** Server-side OpenRouter call with a hard timeout. Returns null when the key or model is not configured. */
export function createOpenRouterCall(env: { OPENROUTER_API_KEY?: string; OPENROUTER_MODEL?: string }, fetchImpl: typeof fetch = fetch): LlmCall | null {
  // Trim: a stray newline pasted into an env var makes the Authorization header invalid and fetch throws before any request is sent.
  // Also drop one pair of surrounding quotes, a common slip when pasting into a dashboard.
  const clean = (v?: string) => v?.trim().replace(/^(["'])([\s\S]*)\1$/, "$2").trim();
  const key = clean(env.OPENROUTER_API_KEY);
  const model = clean(env.OPENROUTER_MODEL);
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
          // Extraction needs no chain of thought. On the free Nemotron model, leaving reasoning on took 17-25s per call
          // (past the timeout); with it off the same prompt answers in 2-3s (measured, see PROMPTS.md).
          reasoning: { enabled: false },
          usage: { include: true },
        }),
        signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
      });
    } catch (e) {
      throw new LlmError(`fetch failed before a response: ${describe(e)}`);
    }
    if (!res.ok) {
      // Provider error bodies describe the problem (bad key, unsupported option, rate limit); they do not contain our key or the visitor's text.
      const body = await res.text().catch(() => "");
      const authHint = res.status === 401 || res.status === 403 ? ` [key shape: ${keyShape(key)}]` : "";
      throw new LlmError(`provider status ${res.status}: ${body.slice(0, 300)}${authHint}`, res.status);
    }
    let data: unknown;
    let raw = "";
    try {
      raw = await res.text();
      data = JSON.parse(raw);
    } catch (e) {
      // A timeout while reading the body surfaces here too, so say which it was.
      const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      throw new LlmError(
        timedOut
          ? `timed out after ${LLM_TIMEOUT_MS} ms while reading the provider body`
          : `provider body is not JSON (content-type ${res.headers.get("content-type") ?? "none"}, ${raw.length} chars, starts with "${raw.trimStart().slice(0, 1)}")`,
      );
    }
    const d = data as { choices?: { message?: { content?: unknown }; finish_reason?: unknown }[]; usage?: { cost?: unknown }; error?: { message?: unknown; code?: unknown } };
    const content = d.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new LlmError(`no message content (provider error: ${String(d.error?.message ?? "none").slice(0, 200)}, code ${String(d.error?.code ?? "none")}, finish_reason ${String(d.choices?.[0]?.finish_reason ?? "none")})`);
    const cost = typeof d.usage?.cost === "number" && Number.isFinite(d.usage.cost) ? d.usage.cost : undefined;
    return { content, costUsd: cost };
  };
}
