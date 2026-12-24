# TESTS.md

Run everything with `npm test` (Vitest). Lint and type-check: `npm run lint`, `npm run typecheck`. CI runs all three.

## Cost engine — `src/lib/engine/engine.test.ts`
| Group | Test | What it covers |
|---|---|---|
| baseline | computes current cost by hand | 1M requests x (1000 in x $8 + 200 out x $40) per 1M = $16,000 |
| baseline | zero requests | costs and savings are 0 |
| levers | frontier keeps same-tier options | "must stay frontier" never offers lower tiers |
| levers | good enough / cheapest floors | chat never drops below mid; classification may use small |
| levers | Anthropic caching uses write + read prices | caching saving is positive and less than the input bill |
| levers | batch on a model with no batch discount | a registry with only DeepSeek gives $0 batch saving |
| levers | batch takes 50% off the batchable share | 50% batchable gives 25% off the line |
| levers | committed capacity | 20% of interactive spend above the threshold; $0 below it |
| no double counting | cache priced on the replacement model | caching stage starts from the post-downgrade cost |
| no double counting | routing is zero when downgraded | a switched line gets no routing saving |
| no double counting | contributions sum to savings | per-lever savings add up exactly; optimised cost stays positive |
| no double counting | order and chained audit trail | levers applied in the documented order, each stage starts where the last ended |
| properties | 500 seeded random lines | no negative cost or saving; optimised <= current; attribution equals savings |
| properties | 100 seeded random lines | doubling request volume doubles current cost |
| messaging | under $50 / above $1,000 | honest low-savings flag and Meterline flag |
| messaging | already efficient line | not pushed to switch |
| scenarios | conservative <= expected <= optimistic | scenario ordering |
| scenarios | pricing version recorded | report carries the registry version |
| validation | invalid input rejected | unknown model, share above 1, extra field all throw |

## Sourced tiers and routing — `src/lib/engine/engine.test.ts`
| Test | What it covers |
|---|---|
| must stay frontier never routes | frontier lines get no routing saving and the output explains why |
| routing still applies to good enough lines | routing is not switched off globally |
| frontier is same-provider only | no cross-vendor equivalence is claimed |
| no sourced placement, never recommended | Haiku for chat, DeepSeek, Together and GPT-OSS 20B are never offered |
| tiers differ by task type | Haiku qualifies for classification but not for code |

## Scaffold — `src/lib/utils.test.ts`
Covers the `cn` class-name helper from the app setup.

## Plain-English intake — `src/lib/intake/intake.test.ts`
All run against mocks; no live model is called. The prompt has not yet been run against a real model (see PROMPTS.md).

| Group | Test | What it covers |
|---|---|---|
| LLM output validation | valid output accepted | JSON, also inside a code fence, parses into form lines |
| LLM output validation | invalid output rejected | malformed JSON, extra fields, out-of-range numbers, unknown model ids, bad enums, empty lines |
| LLM output validation | invalid output triggers fallback | returns `ok: false` with the manual-form message |
| flow | editable lines with inferred marks | valid output becomes form lines that pass the engine schema; settles spend with provider cost |
| flow | missing model | filled with a default and marked inferred |
| flow | input bounds | empty, non-string and over-2000-character text rejected before the guard or LLM is touched |
| flow | guard fails closed | rate limited, cap reached, guard error and missing key all fall back without calling the LLM |
| flow | LLM failure | falls back and still settles the spend reservation |
| OpenRouter client | off without key or model | returns null |
| OpenRouter client | success and HTTP error | returns content and cost; non-OK status throws |

