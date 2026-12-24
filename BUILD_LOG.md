# BUILD_LOG.md

This log is written to be true. Entries marked `TODO(owner)` are things only the owner can fill in, such as hours worked and what happened on days before any code was committed. Nothing here was filled in by guessing, and nothing was backdated.

**Facts the log rests on**
- The brief was received on **2026-12-18** (owner's statement).
- The deadline is release date plus 6 days, **2026-12-24, 11:59 PM IST**.
- The first commit in `git log` is **2026-12-24**. Every commit is from that one calendar day, so the "commits on 5+ distinct days" check in the brief **will not be met**, and no history was rewritten or dated to hide it. Check: `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` prints `1`.
- The nine feature and docs PRs (#1 to #9) were merged between 13:20 and 13:33 IST on 24 December. Those times are when each squash commit was made on `main`; the work behind them took place earlier the same day, in sessions with an AI coding tool (see RETRO.md for how it was used).

**Day numbering (an assumption, see below):** Day 1 is the day the brief arrived, 18 December. Days 1 to 6 are 18 to 23 December. 24 December is the deadline day and is logged as Day 7 so that no real day is left out.

## Day 1 — 2026-12-18
**Hours worked:** TODO(owner)
**Shipped today:** Nothing committed. The brief was received this day.
**Learned:** TODO(owner)
**Stuck on:** TODO(owner)
**Tomorrow:** TODO(owner)

## Day 2 — 2026-12-19
**Hours worked:** TODO(owner)
**Shipped today:** Nothing committed. The brief was shared with the AI assistant in the project chat, and the scope and ideas for the tool were discussed.
**Learned:** TODO(owner)
**Stuck on:** TODO(owner)
**Tomorrow:** TODO(owner)

## Day 3 — 2026-12-20
**Hours worked:** TODO(owner)
**Shipped today:** TODO(owner): nothing was committed on this date.
**Learned:** TODO(owner)
**Stuck on:** TODO(owner)
**Tomorrow:** TODO(owner)

## Day 4 — 2026-12-21
**Hours worked:** TODO(owner)
**Shipped today:** TODO(owner): nothing was committed on this date.
**Learned:** TODO(owner)
**Stuck on:** TODO(owner)
**Tomorrow:** TODO(owner)

## Day 5 — 2026-12-22
**Hours worked:** TODO(owner)
**Shipped today:** TODO(owner): nothing was committed on this date.
**Learned:** TODO(owner)
**Stuck on:** TODO(owner)
**Tomorrow:** TODO(owner)

## Day 6 — 2026-12-23
**Hours worked:** TODO(owner)
**Shipped today:** TODO(owner): nothing was committed on this date.
**Learned:** TODO(owner)
**Stuck on:** TODO(owner)
**Tomorrow:** TODO(owner)

If any of Days 1 to 6 was a day off, write `Hours worked: 0` and a one-line reason. If the real start of building was 24 December, say so here in plain words: a late start is allowed, a hidden one is not.

## Day 7 — 2026-12-24
**Hours worked:** TODO(owner)
**Shipped today:** The whole build, on `main`, as nine pull requests:
- #1 scaffold: Next.js with strict TypeScript, Tailwind, Vitest, and CI (lint, type-check, test, build).
- #3 pricing registry and the deterministic cost engine, with sourced prices (PRICING_SOURCES.md) and tests including a no-double-counting test and seeded property tests.
- #2 drafts of GTM.md, UNIT_ECONOMICS.md, LANDING_COPY.md and METRICS.md.
- #4 workload form (saved in the browser, several lines, presets) and the results page with the lever chart.
- #5 per-IP rate limiter, the atomic $5/day LLM spend cap, and the database schema.
- #7 lead capture after results, with a honeypot, size limits, and the report email through Resend.
- #6 plain-English intake with schema validation and the manual-form fallback. It has only been tested against mocks; it has not been run against a live model yet.
- #8 model tiers rebuilt per task type from linked provider pages (MODEL_TIERS.md), and routing switched off for "must stay frontier" lines.
- #9 public report pages at `/r/<id>`, with a dynamic Open Graph image and Twitter card tags, and no lead data on them.
Then this docs PR: README.md, ARCHITECTURE.md, this log, a RETRO.md outline, and a test that fails if TESTS.md misses a test.
**Learned:** TODO(owner): your own words. Material that really happened and you may draw on: a seeded property test caught a bug in how savings were attributed to levers; the first tier placements were mostly by price and had to be rebuilt per task from linked sources (PR #8).
**Stuck on:** Not finished as of this entry: the deployed URL, screenshots, the demo video, a live run of the intake prompt, CUSTOMER_CONVERSATIONS.md (needs three real calls), the provider-side $5/day limit on the LLM key, and a Lighthouse run. TODO(owner): add anything else.
**Tomorrow:** Deadline is tonight, 11:59 PM IST. TODO(owner): rewrite this line to say what actually happens after this entry.

## Assumptions

The brief allows no questions to Credex during the week, so these were decided without asking:

1. **Day numbering.** "6 days" is read as the 18th to the 23rd with the 24th as the deadline day, logged as Day 7. If the owner reads the brief differently, rename the headings; do not delete a real day.
2. **Missing days are blank, not guessed.** Days 1 to 6 hold only facts known from the project record. Hours and what was learned are for the owner to supply.
3. **Pricing is "current as of 24 December 2026".** Every price was read from the provider's official page on that date (PRICING_SOURCES.md). Gemini explicit-cache storage fees and long-context surcharges are not modelled.
4. **Committed capacity** is a flat 20% off list on interactive traffic, only for lines over $1,000 a month, as the brief states.
5. **LLM provider.** Intake goes through OpenRouter so one key and one spend limit cover whichever model is chosen. The model is not chosen yet (it should be picked after live tests).
6. **Email.** Resend only delivers to the account owner until a domain is verified. Until then email sends are recorded as `failed` or `skipped` and the lead is still stored.
7. **Reports are public by link only,** with no lead data in the table, so they can be shared without a login.
