# DEVLOG.md

Engineering log for 24 December 2026, built from the merged pull requests on `main` (times are IST, the time each squash commit landed). The submission form calls this file `DEVLOG.md`. The day-by-day entries in the required format are in **[BUILD_LOG.md](BUILD_LOG.md)**; this file is about what went wrong and how it was fixed. It contains no hours, because those are for Mukul to state.

## Build order

| Time | PR | What landed |
|---|---|---|
| 13:20 | #1 | Next.js, strict TypeScript, Tailwind, Vitest, CI (lint, type-check, test, build) |
| 13:24 | #3 | Versioned pricing registry and the deterministic cost engine |
| 13:25 | #2 | Drafts of GTM, UNIT_ECONOMICS, LANDING_COPY, METRICS |
| 13:26 | #4, #5 | Workload form and results page; per-IP rate limiter, atomic $5/day spend cap, database schema |
| 13:29 | #7, #6 | Lead capture with email; plain-English intake with schema validation and manual fallback |
| 13:31 | #8 | Sourced per-task model tiers; no routing on "must stay frontier" lines |
| 13:32 | #9 | Public report pages, dynamic Open Graph image, Twitter card tags |
| 13:38 to 13:56 | #10, #11, #12 | README, ARCHITECTURE, build log, test-list check; deployed URL; founder memo and launch post drafts |
| 18:15 to 18:32 | #15, #18, #20, #29 | What-if sliders; usage CSV import; admin dashboard; client or workflow names per line |

## Problems found and how they were fixed

1. **Public report page crashed on the first deploy, and unknown reports returned HTTP 200.** Fixed in #14: the page was repaired, a request proxy now checks the report id first and rewrites unknown ids to the not-found page so the status is a real 404, and the model options stack on phones.
2. **Database writes failed in production.** The migration had not granted the `service_role` access to its tables, and a database outage looked like a generic error. Fixed in #16: the grants are in the migration and outages are reported as 503, so the UI can say what happened.
3. **Live plain-English intake did not work at first.** It took several steps, each found by logging the cause of the failure (#17):
   - The stored OpenRouter key had a stray character at the start and the calls got 401. Env values are now trimmed and pasted quotes are stripped (#21).
   - The 15 second timeout was too short, so it was raised to 25 seconds and the log now says whether a failure was a timeout or a bad format (#23).
   - The free model was spending 17 to 25 seconds on reasoning. Turning reasoning off in the request brought calls to about 2 to 4 seconds with valid JSON (#24). Other free JSON-mode models either refused to turn reasoning off or were rate limited upstream.
4. **The model returned 0 output tokens for a line with requests.** That would have made the line's output cost zero and understated the bill. Fixed in two places (#26): the prompt says never to return 0 tokens when there are requests, and code replaces any such 0 with a per-task default and marks it inferred, so the result does not depend on the model obeying. The before and after are recorded in PROMPTS.md (#25, #27).
5. **Older or unlisted model names ("GPT-5", "gpt-4o-mini") were handled by the LLM's pick.** Fixed in #35: the model in the form is now chosen by code from the name the user wrote. An exact listed name is used as is; an older or unlisted name maps to the same provider and class and is marked inferred. A live check of those inputs is recorded in PROMPTS.md (#37).
6. **Mobile layout.** The what-if scenario table did not fit on phones; it now stacks, and screenshots and Lighthouse scores were refreshed (#39).

## Later in the day: redesign and a misleading limiter message

- **Redesign (#47).** After the build was working, the frontend was redesigned with the colours and Hanken Grotesk typeface from Mukul's portfolio site: a landing hero with a real sample report computed by the engine, a restyled form, results, share and report pages, and CSS-only scroll animations that switch off for reduced motion. The engine, API routes, validation and limits were not changed. Mukul reviewed the look and approved it before it was merged. A follow-up kept the sticky Calculate bar on one row on phones (#49), and the README screenshots and Lighthouse scores were refreshed for the new design (#50).
- **Misleading "used the AI helper a lot" message (#48).** Mukul saw "You have used the AI helper a lot in a short time" without having done so. The cause was that the intake code turned every limiter refusal into "rate limited", including the case where the limiter itself was unavailable (no database store, or the database erroring). There is now a separate "the AI helper is unavailable right now" message with the same fail-closed behaviour (the LLM is not called), and a test for it. The same change raised the intake limit from 5 to 20 calls per IP per hour so a reviewer can try several examples; the $5/day spend cap still bounds cost.

## Tests and CI

- `npm test` runs 83 tests across 14 files (TESTS.md lists each by title, and `tests/docs.test.ts` fails if one is missing). Lint and type-check are clean locally.
- CI (`.github/workflows/ci.yml`) runs lint, type-check, tests and build on every push to `main` and on pull requests. When this file was written, 29 runs on `main` had completed, all successful, from the scaffold through #49. The run for #50 was still in progress, so check the Actions tab on GitHub for the latest commit before submitting.
- The form asks whether CI is green on the latest commit. If it is, "Failing" and this file's explanation do not apply.

## Known open items

- Report emails reach only the Resend account owner until a sending domain is verified; failed sends are recorded and the lead is still saved.
- The intake prompt has had a small number of live runs on a free model (see PROMPTS.md). That is a smoke test, not an accuracy measurement.
- All commits are from 24 December, so the "5+ distinct commit days" check will not pass (BUILD_LOG.md says so).
