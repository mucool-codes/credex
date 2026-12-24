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

## What-if sliders: `src/lib/what-if.test.ts`

| Test title | What it covers |
|---|---|
| with no adjustment returns the same lines and the same numbers as the engine | Sliders at zero change nothing. |
| doubling traffic doubles the current monthly cost | Traffic slider scales the bill linearly. |
| keeps shares inside 0 to 1 and values inside engine limits, so the engine never throws | Extreme slider values are clamped. |
| scenarios stay ordered: conservative saves no more than expected, expected no more than optimistic | Scenario ordering holds after adjustment. |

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
| intake flow | says the helper is unavailable, not that the visitor used it too much, when the limiter has no store | A limiter outage shows "unavailable right now" and still fails closed: the LLM is not called. |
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

## Model name matching — `src/lib/intake/model-match.test.ts`

| Test | What it covers |
|---|---|
| accepts an exact listed model, by name or id tail, without marking it inferred | "GPT-6.2 Sol" and "gpt-oss-20b on Groq" resolve exactly and are not flagged. |
| maps older or unlisted names to the same provider and class, always inferred | GPT-5, GPT-4, "GPT-4-class models", o1 become OpenAI flagship; gpt-4o-mini small; gpt-4o mid; Claude 3 Opus becomes Opus 5.6; Gemini names keep provider and class. All marked inferred. |
| leaves the choice to the visitor when nothing is named or the provider is unknown | No name, or an unknown model like "Falcon", gives no match: the form shows the default, marked inferred. |
| ignores the LLM's own model pick, so GPT-5 can never become a small model | Even if the model returns a small-tier id for "GPT-5", the form gets the OpenAI flagship, marked inferred. |

## Usage CSV import: `src/lib/import/usage-csv.test.ts`

| Test title | What it covers |
|---|---|
| parses quoted fields, escaped quotes and CRLF | The small CSV parser. |
| matches dated and prefixed model names to registry ids, and rejects unknown ones | Export model names map to the price list, unknown names do not. |
| aggregates rows per model, scales to 30 days and derives averages and cache share | Sums, 30-day scaling, average tokens per request, cached share becomes repeated-prefix share. |
| marks unknown models as inferred and leaves volumes blank when there is no request count | Missing data is never invented. |
| rejects files without a model or token column, and oversize files, with a message | Bad files give a clear message instead of an error. |

## Admin dashboard auth: `src/lib/admin/auth.test.ts`

| Test title | What it covers |
|---|---|
| is denied by default: no secret, an empty secret or a short secret all disable it | The dashboard shows emails, so it does not exist without a strong secret. |
| never accepts a password or cookie when no secret is configured | No fallback password. |
| accepts only the exact password and only a cookie derived from the secret | Wrong password and forged cookies are refused; the cookie never contains the secret. |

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

## Client or workflow names: `src/lib/by-name.test.ts`

| Test title | What it covers |
|---|---|
| groups lines that share a name, ignoring case, and totals match the headline | Per-name totals add up to the headline cost and savings; unnamed lines are grouped last. |
| removes names before a report is shared, and names never change the maths | Names are stripped before a shareable report is created and never appear in the engine result. |
