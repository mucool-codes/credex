# RETRO.md

**This file is an outline, not the retro.** Every answer must be written by Mukul, in their own voice, from what actually happened. Each of questions 1 to 4 needs **150 to 400 words**. Question 5 is five ratings with one sentence each. Nothing below is written as an answer; the "Notes" are raw material from the repo history that the owner may use, ignore or correct. Replace each `TODO(owner)` and delete the notes when done.

Word counts are checked by the brief. Check with: `sed -n '/^## 1\./,/^## 2\./p' RETRO.md | wc -w` (adjust the headings for each question).

## 1. What was the hardest bug, and how did you find it?

TODO(owner): write your answer here (150 to 400 words). Say what you saw, what you tried first, what the cause was, and how you know it is fixed.

> Notes (from the pull requests, not an answer):
> - A seeded random property test of the cost engine (PR #3) caught a bug in how a line's savings were attributed to levers, so lever contributions did not match the total. The test is "costs and savings are never negative, optimised never exceeds current, attribution equals savings" in `src/lib/engine/engine.test.ts`. The owner should say whether they remember the symptom and the fix, or pick a different bug they really hit.
> - PR #6 had a fix commit, "drop route runtime config that conflicts with cacheComponents": a Next.js build problem.

## 2. What decision did you reverse, and why?

TODO(owner): write your answer here (150 to 400 words).

> Notes (not an answer):
> - Model tiers. They were first set mostly by price order (PR #3 added them with a note "clarify Opus tier placement"). In PR #8 they were rebuilt per task type, each placement linked to a provider page, with "no sourced placement, no recommendation" and routing switched off for "must stay frontier" lines. See MODEL_TIERS.md. Why: a price-ordered tier says nothing about quality for a task, and the brief says every benchmark needs a source.
> - The working product name changed from a Meterline-branded title to "Tokenwise" (PR #2, "use working product name Tokenwise in business files"). Only the owner knows whether that counts as a reversal.

## 3. How did the intake prompt evolve? Include one input that broke it.

TODO(owner): write your answer here (150 to 400 words) **after** the prompt has run on a live model.

> Notes: no material yet. As of 24 December the intake prompt (PROMPTS.md) has only been run against mocked model replies, so there is no real input that broke it. Run it live with several messy inputs (no model named, two models in one sentence, numbers like "2M" or "a few thousand", a prompt-injection attempt, text in another language), record what the model returned and which checks rejected it, then fill in PROMPTS.md "What did not work" and this answer from those real runs. Do not describe a failure that did not happen.

## 4. How did you use AI coding tools, and when were they wrong?

TODO(owner): write your answer here (150 to 400 words). Disclosure is required.

> Notes (facts the owner can confirm or correct):
> - The code and docs in this repo were written with Claude Code, an AI coding tool, working through pull requests; commits carry a `Co-Authored-By` line. The nine PRs were merged on 24 December.
> - The AI tool wrote this outline and the README, ARCHITECTURE.md and BUILD_LOG.md drafts. The owner is responsible for what is submitted and should be able to explain every file in the Round 2 walkthrough.
> - A time the AI was wrong: TODO(owner). Candidates visible in the history: the tier placements by price (question 2), a Next.js config option that broke the build (PR #6), prices that were read from a page reader's stored copies and need re-checking against the live pages (PRICING_SOURCES.md and MODEL_TIERS.md say so). The owner must say which really happened and how it was noticed.

## 5. Self-ratings (1 to 10, one sentence each)

These are the owner's own judgments. They are left blank on purpose.

| Area | Rating (1-10) | One sentence why |
|---|---|---|
| Discipline | TODO(owner) | TODO(owner) |
| Code quality | TODO(owner) | TODO(owner) |
| Design sense | TODO(owner) | TODO(owner) |
| Problem-solving | TODO(owner) | TODO(owner) |
| Product thinking | TODO(owner) | TODO(owner) |
