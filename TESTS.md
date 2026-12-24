# TESTS.md

Run every automated test with one command: `npm test` (Vitest, `vitest run`). CI also runs `npm run lint`, `npm run typecheck` and `npm run build` (see `.github/workflows/ci.yml`). To run one file: `npx vitest run src/lib/engine/engine.test.ts`.

No test calls a live LLM, Supabase or Resend. Everything that would touch the network is replaced by a mock or an in-memory store, so the suite runs offline and costs nothing.

`tests/docs.test.ts` fails if any test title below is missing or reworded, or if a test file is not named here. Add a row when you add a test. The titles in the second column are copied from the test source, so they can be searched.

Requirement check (CLAUDE.md section 6): at least 8 tests, at least 5 on the cost engine including a no-double-counting proof, at least 2 on LLM-output validation. Tests below marked **[double-count]** and **[LLM validation]** are the ones that satisfy those two rules.

## Cost engine: `src/lib/engine/engine.test.ts`

| Group | Test title | What it covers |
|---|---|---|
| baseline | computes current cost by hand: 1M req x (1000 in x $8 + 200 out x $40) per 1M | Current cost equals the hand-calculated $16,000 for one line. |
| baseline | zero requests costs nothing and saves nothing | Zero volume gives zero cost and zero savings (no divide-by-zero). |
| levers | downgrade respects 'must stay frontier': only same-tier models are considered | A frontier line is never offered a lower tier. |
| levers | 'good enough' chat never drops below mid tier; 'cheapest' classification may use small | Per-task quality floors. |
| levers | prompt caching uses Anthropic's write+read prices, not a flat discount | Caching saving is positive and below the input bill, using real write and read prices. |
| levers | batch lever does nothing on a model with no batch discount | A registry containing only DeepSeek gives $0 batch saving. |
| levers | batch takes 50% off the batchable share on Anthropic | 50% batchable means 25% off the line. |
| levers | committed capacity: flat 20% on interactive spend only above the threshold | The 20% discount applies to interactive spend over the threshold, and $0 below it. |
| no double counting | caching on a model being replaced contributes nothing for the old model's cache price **[double-count]** | When a line is downgraded, caching is priced on the replacement model, not the old one. |
| no double counting | routing contributes nothing when the line is downgraded **[double-count]** | A switched line gets no routing saving. |
| no double counting | lever contributions sum exactly to total savings, and stacking is multiplicative not additive **[double-count]** | Per-lever savings add up to the total with no overlap. |
| no double counting | levers are applied in the documented order and audit chains stage to stage **[double-count]** | Each stage starts from where the previous one ended. |
| properties (seeded random) | costs and savings are never negative, optimised never exceeds current, attribution equals savings | 500 seeded random lines. |
| properties (seeded random) | doubling request volume doubles the current cost | 100 seeded random lines. |
| sourced per-task tiers | 'must stay frontier' never routes traffic to a lower tier | Frontier lines get no routing and the output says why. |
| sourced per-task tiers | routing still applies to a 'good enough' line that stays on its model | Routing is not switched off globally. |
| sourced per-task tiers | 'must stay frontier' only offers same-provider models (no cross-vendor equivalence claimed) | No cross-vendor equivalence is claimed. |
| sourced per-task tiers | a model with no sourced placement for a task is never recommended | Models without a sourced placement are never offered. |
| sourced per-task tiers | tiers differ by task type: Haiku qualifies for classification but not for code | Placements are per task type. |
| messaging, scenarios, input safety | tiny workloads get the honest under-$50 message | Under $50/month flag. |
| messaging, scenarios, input safety | big savings surface Meterline above $1,000/month | Meterline flag above $1,000/month. |
| messaging, scenarios, input safety | a line already on the cheapest acceptable model is not pushed to switch | "Already efficient" verdict. |
| messaging, scenarios, input safety | conservative <= expected <= optimistic savings | Scenario ordering. |
| messaging, scenarios, input safety | reports carry the pricing version | The registry version is stored on the result. |
| messaging, scenarios, input safety | rejects invalid input: unknown model, out-of-range share, extra field | Engine input schema is strict. |

## Plain-English intake: `src/lib/intake/intake.test.ts`

All run against mocks. The prompt has not yet been run against a live model (see PROMPTS.md).

| Group | Test title | What it covers |
|---|---|---|
| LLM output validation | accepts valid output, including a code fence, and the lines pass the engine's own schema **[LLM validation]** | Valid JSON, also inside a code fence, becomes form lines the engine accepts. |
| LLM output validation | rejects malformed JSON, extra fields, out-of-range numbers and unknown models **[LLM validation]** | Bad model output is refused by the Zod schema. |
| LLM output validation | invalid output triggers the manual-form fallback instead of an error **[LLM validation]** | Returns `ok: false` with the manual-form message. |
| intake flow | returns editable form lines with inferred fields marked, ready for review | Inferred values are marked so the user can review them. |
| intake flow | marks a missing model as inferred and fills a default | A missing model gets a default and an inferred mark. |
| intake flow | rejects empty and over-long input before touching the guard or the LLM | Server-side 2000-character bound. |
| intake flow | falls back, without calling the LLM, when rate limited, capped, unconfigured, or the guard errors | Fail-closed behaviour. |
| intake flow | falls back and still settles the reservation when the LLM call fails | The spend reservation is always settled. |
| OpenRouter client | is off without a key or model | Returns null, so intake falls back. |
| OpenRouter client | returns content and provider cost, and maps HTTP errors to a thrown error | Success and non-OK status. |
| OpenRouter diagnostics | surfaces the provider's status and message, and never the key | A 400 body ends up in the error text for server logs; the key does not. |
| OpenRouter diagnostics | trims whitespace from env values so a pasted newline cannot break the header | A trailing newline in the key or model no longer makes fetch throw. |
| OpenRouter diagnostics | asks the provider to skip reasoning, because extraction does not need it and reasoning made free models miss the timeout | The request body carries `reasoning: {enabled: false}`; measured 2-3s instead of 17-25s on the free Nemotron model. |
| key diagnostics | reports the shape of a rejected key without revealing it, and strips pasted quotes | A 401 logs key length, prefix check and odd characters, never the key; surrounding quotes are removed. |
| body read diagnostics | tells a non-JSON body apart from a timeout, without logging content | A timeout during the body read is reported as a timeout; other bad bodies log content-type, length and first character only. |
| zero-token estimates | replaces a 0 token estimate on a line with requests by a visible, inferred default | The real live case: 0 output tokens for a long-document summarisation line gets a task-type default and is marked inferred. |
| zero-token estimates | marks the field inferred even when the model forgot to, and leaves a no-usage line alone | Backstop does not depend on the model's honesty; a line with 0 requests is not touched. |

## Live spot-check: `src/lib/spotcheck/spotcheck.test.ts`

All run against mocks; no test calls OpenRouter. The spot-check is a bonus feature and never touches the cost engine.

| Test title | What it covers |
|---|---|
| spot-check reserves both models' worst-case cost from their registry prices before any call | Spend is reserved from the real list prices of both models, before either call. |
| spot-check falls back without calling any model when rate limited, capped or unconfigured | Fail-closed behaviour, including a guard (database) error. |
| spot-check rejects empty, over-long, unknown-model and same-model requests before touching the guard | Server-side input bounds and validation. |
| spot-check shows a model as unavailable instead of substituting another model's answer, and settles the reservation | An unavailable model is labelled as such; the reservation is settled to real cost. |
| spot-check never calls a model that has no known slug | Unmapped models are never called or reserved. |
| spot-check maps a 402 to no_credits, rejects an answer served by a different model, and never sends the key anywhere but the header | OpenRouter client behaviour: no credits, model mismatch, no fallbacks. |
| spot-check reads slug overrides from the env value and ignores malformed ones | Slug mapping from `SPOTCHECK_SLUGS`. |

## Rate limits and the daily spend cap: `src/lib/limits/limits.test.ts`

| Test title | What it covers |
|---|---|
| allows up to the limit, then blocks with a retry hint | Per-IP fixed window. |
| counts each IP and each scope separately | Keys are per IP and per scope. |
| fails closed when the store errors | A store outage denies the request. |
| never lets parallel reservations exceed $5 | The $5/day cap under concurrent requests. |
| refuses a single reservation above the cap | One oversized reservation is denied. |
| an env value cannot raise the cap above $5 | `LLM_DAILY_CAP_USD` can only lower the cap. |
| settling frees unused budget and charges overruns | Reservation is replaced by the real cost. |
| fails closed when the store errors or the amount is invalid | Bad amounts and store errors deny. |

## Lead capture: `src/lib/leads/leads.test.ts`

| Test title | What it covers |
|---|---|
| accepts an email alone and trims optional fields | Only the email is required. |
| rejects a bad email, unknown fields and over-long text | Strict schema with length bounds. |
| links to the report and escapes the URL in HTML | The report email carries the link and escapes it. |

## Public reports: `src/lib/reports.test.ts`

| Test title | What it covers |
|---|---|
| are URL-safe, 10 chars and unique | Report id format. |
| lookup refuses ids that could alter the database query | Id pattern check before any query. |

## Workload form: `src/lib/form/form-lines.test.ts`

| Test title | What it covers |
|---|---|
| converts every preset into valid engine input | Presets pass the engine schema. |
| converts percent fields to shares | 0-100 form fields become 0-1 shares. |
| reports empty and out-of-range fields per line | Per-line validation messages. |
| restores saved state and rejects corrupt or unknown-model data | The saved form (localStorage) is validated on load. |

## Results page: `src/components/results-view.test.tsx`

| Test title | What it covers |
|---|---|
| shows headline numbers, the chart alternative text and Meterline above $1,000/month | Headline numbers, chart text alternative, Meterline callout. |
| is honest when savings are under $50 a month | Honest low-savings message, no Meterline push. |

## Scaffold: `src/lib/utils.test.ts`

| Test title | What it covers |
|---|---|
| merges conflicting tailwind classes, keeping the last | The `cn` class-name helper. |

## Documentation check: `tests/docs.test.ts`

| Test title | What it covers |
|---|---|
| lists every automated test by its exact title | Fails if a test exists that this file does not list. |
| names every test file | Fails if a test file is missing from this file. |
