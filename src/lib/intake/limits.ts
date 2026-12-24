/** Hard server-side bounds for the plain-English intake. Enforced in code, never only in the browser. */
export const MAX_INTAKE_CHARS = 2000;
/** Largest request body we will even read (JSON overhead on top of the text cap). */
export const MAX_BODY_BYTES = 8 * 1024;
export const MAX_INTAKE_LINES = 10;
/** Free reasoning models can take 15s or more; 25s keeps the page usable while the fallback form stays one click away. */
export const LLM_TIMEOUT_MS = 25_000;
export const LLM_MAX_OUTPUT_TOKENS = 1200;
/**
 * Pessimistic cost of one intake call, reserved against the $5/day cap before the call.
 * Prompt about 1.5K tokens + 2000 chars of input (about 500 tokens) + 1.2K output at a
 * deliberately high $5 / $25 per 1M tokens is about $0.04, so we reserve $0.05.
 */
export const ESTIMATED_CALL_USD = 0.05;
