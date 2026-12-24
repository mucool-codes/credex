/** Hard server-side bounds for the live spot-check. Enforced in code, never only in the browser. */
export const MAX_SPOTCHECK_CHARS = 1500;
/** Largest request body we will even read (JSON overhead on top of the text cap). */
export const MAX_SPOTCHECK_BODY_BYTES = 8 * 1024;
export const SPOTCHECK_MAX_OUTPUT_TOKENS = 400;
export const SPOTCHECK_TIMEOUT_MS = 25_000;
/** Reply text is cut to this length before it is sent to the browser. */
export const MAX_REPLY_CHARS = 4000;
/** Pessimistic input token count: one token per 2 characters is above what English text, code or most other scripts need. */
export const CHARS_PER_TOKEN_FLOOR = 2;
/** Fixed allowance for the request wrapper (role markers and the like). */
export const PROMPT_OVERHEAD_TOKENS = 50;
