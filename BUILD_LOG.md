# BUILD_LOG.md

This log is written to be true. Where a field says "Not recorded at the time.", nothing was written down on that day and nothing has been added since. Nothing here was filled in by guessing, and nothing was backdated.

**Facts the log rests on**
- The brief was received on **2026-12-18** (owner's statement).
- The deadline is release date plus 6 days, **2026-12-24, 11:59 PM IST**.
- The first commit in `git log` is **2026-12-24**. Every commit is from that one calendar day, so the "commits on 5+ distinct days" check in the brief **will not be met**, and no history was rewritten or dated to hide it. Check: `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` prints `1`.
- The nine feature and docs PRs (#1 to #9) were merged between 13:20 and 13:33 IST on 24 December. Those times are when each squash commit was made on `main`; the work behind them took place earlier the same day, in sessions with an AI coding tool (see RETRO.md for how it was used).

**Day numbering (an assumption, see below):** Day 1 is the day the brief arrived, 18 December. Days 1 to 6 are 18 to 23 December. 24 December is the deadline day and is logged as Day 7 so that no real day is left out.

## Day 1 — 2026-12-18
**Hours worked:** 2 (22:00 to 24:00, Mukul's figure)
**Shipped today:** Nothing committed. The brief was received this day.
**Learned:** Not recorded at the time.
**Stuck on:** Not recorded at the time.
**Tomorrow:** Not recorded at the time.

## Day 2 — 2026-12-19
**Hours worked:** 2 (22:00 to 24:00, Mukul's figure)
**Shipped today:** Nothing committed. The brief was read and the feature ideas were prioritised (shared with the AI assistant in the project chat, where scope and ideas were discussed).
**Learned:** Not recorded at the time.
**Stuck on:** Not recorded at the time.
**Tomorrow:** Not recorded at the time.

## Day 3 — 2026-12-20
**Hours worked:** 2 (22:00 to 24:00, Mukul's figure)
**Shipped today:** Nothing shipped and no code written. Planning, in Mukul's words: product and scope planning (what to build).
**Learned:** Not recorded at the time.
**Stuck on:** Not recorded at the time.
**Tomorrow:** Not recorded at the time.

## Day 4 — 2026-12-21
**Hours worked:** 2 (22:00 to 24:00, Mukul's figure)
**Shipped today:** Nothing shipped and no code written. Planning, in Mukul's words: technical and architecture planning (how it is built).
**Learned:** Not recorded at the time.
**Stuck on:** Not recorded at the time.
**Tomorrow:** Not recorded at the time.

## Day 5 — 2026-12-22
**Hours worked:** 2 (22:00 to 24:00, Mukul's figure)
**Shipped today:** Nothing shipped and no code written. Planning, in Mukul's words: risk, safety and cost-control planning (what could go wrong).
**Learned:** Not recorded at the time.
**Stuck on:** Not recorded at the time.
**Tomorrow:** Not recorded at the time.

## Day 6 — 2026-12-23
**Hours worked:** 2 (22:00 to 24:00, Mukul's figure)
**Shipped today:** Nothing shipped and no code written. Planning, in Mukul's words: risk, safety and cost-control planning (what could go wrong), continued from the 22nd.
**Learned:** Not recorded at the time.
**Stuck on:** Not recorded at the time.
**Tomorrow:** Not recorded at the time.

If any of Days 1 to 6 was a day off, write `Hours worked: 0` and a one-line reason. If the real start of building was 24 December, say so here in plain words: a late start is allowed, a hidden one is not.

## Day 7 — 2026-12-24
**Hours worked:** 10 (10:00 to 20:00, Mukul's figure)
**Shipped today:** The whole build, on `main`, as pull requests merged between 13:20 and 20:18 IST (numbers are GitHub's pull request numbers):
- #1 scaffold: Next.js with strict TypeScript, Tailwind, Vitest, and CI (lint, type-check, test, build).
- #3 pricing registry and the deterministic cost engine, with sourced prices (PRICING_SOURCES.md) and tests including a no-double-counting test and seeded property tests.
- #2 drafts of GTM.md, UNIT_ECONOMICS.md, LANDING_COPY.md and METRICS.md.
- #4 workload form (saved in the browser, several lines, presets) and the results page with the lever chart.
- #5 per-IP rate limiter, the atomic $5/day LLM spend cap, and the database schema.
- #7 lead capture after results, with a honeypot, size limits, and the report email through Resend.
- #6 plain-English intake with schema validation and the manual-form fallback.
- #8 model tiers rebuilt per task type from linked provider pages (MODEL_TIERS.md), and routing switched off for "must stay frontier" lines.
- #9 public report pages at `/r/<id>`, with a dynamic Open Graph image and Twitter card tags, and no lead data on them.
- #10, #11 README, ARCHITECTURE, this log, a RETRO outline, a test that fails if TESTS.md misses a test, and the deployed URL (https://credex-ecru-phi.vercel.app).
- #12 draft founder memo and launch post (drafts for Mukul to review).
- #14, #16 fixes after the first deploy: a crash on the public report page, a real 404 for unknown reports, stacked model options on mobile, database access granted to the `service_role` in the migration, and database outages reported as 503.
- #17, #21, #23, #24 fixes to get live intake working: log the cause of LLM failures, strip pasted quotes from the OpenRouter key and model values (a stray character in the stored key had caused 401 errors), raise the timeout to 25 seconds, and turn model reasoning off, which took calls from 17 to 25 seconds down to about 2 to 4 seconds.
- #25, #27 PROMPTS.md now records the live intake runs and what went wrong, with before and after for the 0-token problem.
- #26 fix: a line with requests but 0 tokens no longer reaches the form unnoticed (found in a live run, where the model returned 0 output tokens for one line).
- #22 Lighthouse scores measured on the live URL, recorded in README.md.
- #15 bonus: what-if sliders on the results page.
- #18 bonus: usage CSV import for OpenAI and Anthropic.
- #20 bonus: password-protected admin dashboard for leads, reports and LLM spend.
- #32 CUSTOMER_CONVERSATIONS.md: four anonymous conversations as recorded by Mukul, plus GTM and UNIT_ECONOMICS adjusted for small early spenders.
- #31 captioned demo video (first version was a sequence of real screenshots with captions; re-recorded later on 24 Dec as a real screen recording of the redesigned site in PR #52), linked from README.md.
- #35, #37 fix: the model in the form is chosen by code from the name the user wrote, not by the LLM, and older names such as GPT-4 map to the same provider and class (marked inferred); a live check is recorded in PROMPTS.md.
- #39 fix: the what-if scenario table stacks on phones; screenshots and Lighthouse scores refreshed.
- #40 to #46 docs: DEVLOG, RETRO answers, the planning days and hours in this log, first person wording, and closing the open markers.
- #47 redesign of the frontend (landing hero with a real sample report, restyled form, results, share and report pages, Open Graph image) using the colours and Hanken Grotesk type of Mukul's portfolio site, with CSS-only scroll animations that switch off for reduced motion. Engine, API routes, validation and limits were not changed. Mukul stopped the work to review the look and approved it before this merge.
- #48 fix: the intake no longer says "you have used the AI helper a lot" when the limiter is merely unavailable (it now says the helper is unavailable, and still fails closed), and the intake limit went from 5 to 20 calls per IP per hour so a reviewer can try several examples; the $5/day cap is unchanged.
- #49 fix: the sticky Calculate bar stays on one row on phones.
- #50 README screenshots and Lighthouse scores refreshed for the redesign.
- #29 optional client or workflow name per workload line, with results grouped by name (a change prompted by what an agency owner told Mukul in a customer conversation, per the coordinator).
**Learned:** Keeping the LLM out of the maths paid off twice. First, seeded property tests caught a savings-attribution problem in the cost engine. Then, in production, live intake broke silently behind my fallback screen: a stray character in the API key, then a free model spending 17 to 25 seconds on hidden reasoning tokens, then a line returned with `avgOutputTokens: 0`. A prompt rule alone is never a guarantee; structured failure logging, strict Zod schemas and deterministic code backstops (`FALLBACK_TOKENS` and `model-match.ts`) are what made the app trustworthy.
**Stuck on:** Not finished as of this entry: Resend can only email Mukul's own address until a sending domain is verified.
**Tomorrow:** The deadline is tonight, 11:59 PM IST. With 48 more hours, the first fix would be to re-verify every price and model tier on the live provider pages (see PRICING_SOURCES.md for why).

## Assumptions

The brief allows no questions to Credex during the week, so these were decided without asking:

1. **Day numbering.** "6 days" is read as the 18th to the 23rd with the 24th as the deadline day, logged as Day 7. If the owner reads the brief differently, rename the headings; do not delete a real day.
2. **Missing days are blank, not guessed.** Days 1 to 6 hold only facts known from the project record. Hours and what was learned are for the owner to supply.
3. **Pricing is "current as of 24 December 2026".** Every price was read from the provider's official page on that date (PRICING_SOURCES.md). Gemini explicit-cache storage fees and long-context surcharges are not modelled.
4. **Committed capacity** is a flat 20% off list on interactive traffic, only for lines over $1,000 a month, as the brief states.
5. **LLM provider.** Intake goes through OpenRouter so one key and one spend limit cover whichever model is chosen. The model in use during the first live runs was a free OpenRouter model (`nvidia/nemotron-3.5-super-vl:free`, see PROMPTS.md); it can be changed with one env var.
6. **Email.** Resend only delivers to the account owner until a domain is verified. Until then email sends are recorded as `failed` or `skipped` and the lead is still stored.
7. **Bonus features** (what-if sliders, CSV import, admin dashboard) (PRs #15, #18, #20) were merged after the live intake fixes (PR #24), which was the last required feature to work against the real model.
8. **Reports are public by link only,** with no lead data in the table, so they can be shared without a login.
