# RETRO.md

Answers are Mukul's own, as given on 24 December 2026. Where an answer said "we" for Mukul and Claude it now says "I" or "Claude", and a few facts were corrected against the repository (see the note at the end).

## 1. What was the hardest bug, and how did you find it?

The hardest bug was getting live plain-English intake working after the first deploy (PRs #17, #21, #23, #24). The endpoint is designed to never show a crash screen and always fall back to the manual form, so every failure looked identical from the UI: a silent fallback with no clue whether the problem was auth, network, latency, or bad JSON.

Working with Claude, I started by trimming env values and logging the actual failure reason (#17). That surfaced an HTTP 401 from OpenRouter. Logging the key's shape without printing the secret, and stripping pasted quotes (#21), revealed the first real cause: a stray character at the front of the stored API key.

With auth fixed, calls still failed, now by hitting the 15-second timeout. The timeout went up to 25 seconds, and the logs now said whether a response failed by timeout or by format (#23). They showed the free model (nvidia/nemotron-3.5-super-vl:free) spending 17 to 25 seconds on reasoning tokens before producing the JSON answer. Other free JSON-mode models that were tried either refused to disable reasoning (HTTP 400, "Reasoning is mandatory") or returned HTTP 429 upstream.

The fix (#24) was sending `reasoning: { enabled: false }` in the OpenRouter request, since extraction needs no chain of thought. Latency dropped from 17 to 25 seconds to about 2 to 3 seconds, with valid JSON. I know it is fixed because the live smoke runs recorded in PROMPTS.md parsed cleanly within a few seconds, and the failure-handling paths are covered by unit tests in `intake.test.ts`.

## 2. What decision did you reverse, and why?

I reversed how model tiers were defined. In the initial cost engine (PR #3), models were placed into flagship, mid, and small mostly by price order: one global tier per model regardless of task. That was fast to ship, but it broke the product's honesty rule. A lower price does not tell you whether a model is safe for a given task, and cross-vendor marketing pages do not prove two vendors' models perform equally.

In PR #8, I replaced price-ordered global tiers with sourced, per-task tier placements in `placements.ts`, and documented every row in MODEL_TIERS.md with a link to the provider's official page. That changed three behaviours:

- **No sourced placement, no recommendation.** Models without official use-case guidance (`deepseek/*`, `together/*`, `groq/gpt-oss-20b`) are still priced, so users can enter them as their current model, but they are never recommended. `anthropic/haiku-5.5` is only placed for classification and extraction, never for code generation.
- **Same provider only for "must stay frontier".** Provider pages only describe a vendor's own lineup, so lines requiring frontier quality are only offered flagship models from the same provider.
- **No routing on frontier lines.** Routing moves part of the traffic to a cheaper tier, which contradicts "must stay frontier", so routing is skipped for those lines.

Trading away some recommendation coverage was worth it to avoid inventing tiers the evidence does not support.

## 3. How did the intake prompt evolve? Include one input that broke it.

The intake prompt (`prompt.ts`) extracts structured JSON, and a strict Zod schema (`schema.ts`) validates everything in code. Before the prompt could even be evaluated, live calls failed on the stray key character (#21) and slow default reasoning (#24). Once live calls ran in 2 to 3 seconds, two prompt revisions followed.

**Forbidding zero-token estimates (PR #26).** The input that broke it: "a support bot on GPT-5 about 40,000 chats a month (3,000 tokens in, 400 out), plus Claude Sonnet summarising about 5,000 long documents overnight (about 20k tokens each)." Line 2 came back with the right model, volume, input size and `batchablePct: 100`, but `avgOutputTokens: 0`. It was marked inferred, but a zero would make that line's output cost $0 and silently understate the bill. The prompt now says never to return 0 tokens when `requestsPerMonth` is above 0, with rough per-task guides, and `FALLBACK_TOKENS` in `to-form.ts` replaces any 0 with a per-task default marked inferred. On the live rerun (6.5 seconds), line 2 returned `avgOutputTokens: 550`, so the prompt change alone fixed that run, and the code backstop stays unit-tested.

**Taking model selection away from the LLM (PR #35).** A demo run mapped "GPT-5", which is not in the registry, to a small GPT-6 model, which would understate the user's bill. The LLM now only echoes `namedModel`, the wording the user wrote, and deterministic code in `model-match.ts` picks the model. Exact listed names are kept; older names such as "GPT-4", "GPT-5" and "gpt-4o-mini" map to the same provider's class and are always marked inferred.

All live checks so far are a small smoke test, not an accuracy benchmark.

## 4. How did you use AI coding tools, and when were they wrong?

Claude Code, an AI coding tool, wrote most of the code and drafted all of the documents in this repository, working through scoped pull requests gated by CI (lint, type-check, tests, build); most commits carry a Co-Authored-By trailer. It scaffolded the Next.js app, built the deterministic cost engine, wired Supabase, Resend and OpenRouter, wrote the tests, and drafted the written deliverables (README, ARCHITECTURE, DEVLOG, BUILD_LOG and others) from the repository. My part was the planning on 18 to 23 December, directing and reviewing the work on 24 December, and the four anonymous customer conversations (CUSTOMER_CONVERSATIONS.md), where the agency owner's pain point became the per-client or workflow grouping feature (PR #29).

The AI was wrong several times, and rules, builds or live testing caught it:

- **Tiers and routing (PR #3 to #8).** It placed models by price order and allowed routing on "must stay frontier" lines, both against the brief.
- **Public report crash (PR #14).** It passed a function prop from a Server Component to the lead form, which crashed `/r/[id]` in production with React error 441. Unknown ids also returned HTTP 200 instead of 404.
- **Database grants (PR #16).** The first migration lacked the service role grants, and database failures showed as "Too many requests".
- **Model choice (PR #35).** Early intake trusted the LLM's `modelId` for unlisted names.

I treated the AI as a fast implementer whose output still had to pass strict schemas, deterministic tests and live checks before submission.

## 5. Self-ratings (1 to 10, one sentence each)

| Area | Rating (1-10) | One sentence why |
|---|---|---|
| Discipline | 5 | All commits landed on 24 December instead of across 5+ distinct commit days, even though the brief and planning began on 18 December. |
| Code quality | 8 | Strict TypeScript, deterministic cost maths, CI checks, and 82 tests across 14 files (including seeded property tests and a TESTS.md sync test) keep the core solid, though a few fallback paths are only unit-tested. |
| Design sense | 7 | The form, results and public report views are clean and responsive on mobile (#14, #39) with clear "Inferred" cues and dynamic OG images, though the visuals have not been iterated with real users yet. |
| Problem-solving | 8 | Stacked production failures (key formatting, reasoning-token timeouts, 0-token outputs, React error 441, missing database grants) were isolated systematically with targeted logging and deterministic code backstops. |
| Product thinking | 8 | Keeping AI strictly at intake, showing an honest under-$50 message with no login, and shipping client or workflow cost grouping from a real agency interview (#29) while stripping client names from public links showed clear user focus. |

---

_Corrections made against the repository when this file was written: "we" became "I" or "Claude"; steps that Claude and the deploy session carried out are no longer attributed to Mukul alone; "documentation outlines" now says Claude drafted the full documents and wrote most of the code; "commits carry a trailer" became "most commits" (27 of 41); the optional second example in question 1 and the "suggested draft" note were removed._
