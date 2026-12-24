# ARCHITECTURE.md

How Tokenwise (the Meterline LLM Cost Optimizer; "Tokenwise" is the working product name in `src/lib/brand.ts`) is put together, and why. Everything here describes code that is on `main`; where something is a plan or an estimate it says so.

## System diagram

```mermaid
flowchart LR
  V[Visitor browser] -->|1 plain-English text| I[POST /api/intake]
  I --> G{Guard: length, per-IP limit,<br/>key set, $5/day cap}
  G -->|any check fails| F[Manual-form fallback message]
  G -->|all pass| L[OpenRouter LLM call<br/>25 s timeout, 1200 max tokens, reasoning off]
  L --> Z{Zod schema<br/>validation}
  Z -->|invalid| F
  Z -->|valid| R[Editable form lines,<br/>inferred fields marked]
  F --> M[Manual workload form]
  R --> M
  V -->|2 types or edits lines| M
  M -->|3 Calculate| E[Cost engine<br/>pure TypeScript, no LLM]
  E --> P[Results page:<br/>headlines, per-line, top 3, lever chart]
  P -->|4 Share or email| RP[POST /api/reports]
  RP -->|server recomputes with the same engine| E2[Cost engine on server]
  E2 --> DB[(Supabase Postgres:<br/>reports, leads,<br/>rate_limits, llm_spend)]
  P -->|5 email after results| LD[POST /api/leads]
  LD --> DB
  LD --> RS[Resend: report link email]
  DB --> PUB[/r/id public page<br/>+ Open Graph image/]
```

ASCII version of the main path:

```
text -> /api/intake -> guard -> LLM -> Zod -> editable form -> engine -> results
                         |          |      |                     |
                         +----------+------+--> manual form       +--> /api/reports -> /r/<id>
                       (any failure falls back, never an error page)      /api/leads  -> Resend
```

## Data flow, from plain English to the final report

1. **Intake (optional).** The visitor types something like "we run a support bot on GPT-style models, about 200k chats a month". The browser posts the text to `POST /api/intake` (`src/app/api/intake/route.ts`). Nothing about the cost calculation depends on this step.
2. **Guard.** `runIntake` (`src/lib/intake/run.ts`) checks in this order: the text is a non-empty string of at most 2,000 characters; the per-IP rate limit; the OpenRouter key and model are configured; `$0.05` can be reserved against today's `$5` cap in the database. Any failure returns `ok: false` plus a plain-language message, and the page shows the manual form.
3. **LLM call.** `createOpenRouterCall` (`src/lib/intake/llm.ts`) sends the system prompt (`src/lib/intake/prompt.ts`, listed in PROMPTS.md) with `temperature: 0`, JSON output mode, reasoning switched off (on the free model in use it took 17 to 25 seconds per call and missed the timeout; off, calls took 2 to 4 seconds), a 25 second timeout and a 1,200 token output limit. Its only job is to turn text into structured lines. It does not price, rank or recommend anything.
4. **Validation.** `parseIntakeReply` parses the reply and checks it with a strict Zod schema (`src/lib/intake/schema.ts`): no extra keys, numbers in range, model ids only from our pricing registry, enums for task type and quality. Anything else is discarded and treated as an LLM failure.
5. **Review.** Valid lines become form lines. Fields the model guessed are marked "inferred" in the form. No cost is shown until the visitor presses Calculate, so they can fix every value first. The form is saved in `localStorage`, so it survives a reload.
6. **Cost engine.** `calculateWorkload` (`src/lib/engine/engine.ts`) is pure arithmetic over the pricing registry (`src/lib/pricing/registry.ts`). It runs in the browser for the results page. For each line it applies the levers in a fixed order, each one measured on the cost the previous one left:
   `baseline -> downgrade -> routing -> caching -> batch -> committed capacity`.
   Downgrade comes first because it changes which model's prices every later lever uses. Routing is skipped on a downgraded line (it is already on the cheap model) and on "must stay frontier" lines. Caching and batch are then priced on the model the line ends up on, with that provider's real cache read/write and batch prices. Committed capacity (a flat 20% of interactive spend) comes last and only above a spend threshold, because it is a discount on whatever is left. Because each stage starts from the previous stage's cost, the per-lever savings add up exactly to the total; a test proves it. Every assumption (cache hit rate, routing share per task, 20% committed discount) lives in `src/lib/engine/assumptions.ts` and is shown on the results page.
7. **Results page.** Headline numbers (current monthly, optimised monthly, annual savings), per-line breakdown with a one-sentence reason, top three model options per line, a lever chart with a text alternative, and the messaging rule: under $50/month savings gets an honest "you are already efficient" message, over $1,000/month surfaces Meterline.
8. **Share link.** `POST /api/reports` accepts only the workload lines. The server validates them and recomputes the result with the same engine before storing it, so a visitor cannot publish an invented savings number. The id is 10 random URL-safe characters. The public page `/r/<id>` and its Open Graph image (`src/app/r/[id]/opengraph-image.tsx`) read the `reports` table, which has no email, company or lead column.
9. **Lead capture.** Only after results does the page offer an email field (company, role and spend band optional). `POST /api/leads` applies the per-IP limit, a body size cap and a Zod schema, ignores honeypot submissions, saves the lead in the `leads` table, and sends the report link through Resend. If email fails the lead is still saved and `email_status` records `failed`.

## Why this stack

| Choice | Why |
|---|---|
| Next.js (App Router) + TypeScript strict | One codebase for pages, API routes and the dynamic Open Graph image; deploys on Vercel with no server to run; types make the engine's input and output explicit. |
| Tailwind CSS | Fast, consistent styling without a component template. A small shadcn-style `Button` is used; there is no dashboard template. |
| Zod | The same library validates the workload, the LLM output and the lead form, so "valid" means one thing everywhere. |
| Supabase (Postgres) | The brief asks for a real backend. Atomic SQL functions give a rate limiter and a spend counter that stay correct under concurrent requests. Accessed server-side only, through a ~50 line PostgREST client (`src/lib/server/supabase.ts`) instead of the SDK. Row level security is on with no policies, so the public key could read nothing. |
| Resend | Simple transactional email API. Sending to anyone other than the account owner needs a verified domain; until then sends are recorded as `failed` or `skipped` and the lead is still kept. |
| OpenRouter | One key reaches many models, so the intake model can be changed with an env var and the provider-side spend limit lives in one place. |
| Vitest + GitHub Actions | Fast tests with no browser; CI runs lint, type-check, test and build on every push to `main` and on pull requests. |

## How LLM cost and latency are bounded

Cost, from the outside in:

- **Only one place calls a model.** The cost engine and recommendations never do. A visitor who never uses plain-English intake costs nothing.
- **Input bound.** Intake text is capped at 2,000 characters and request bodies over 8 KB are refused unread, validated on the server.
- **Output bound.** `max_tokens` is 1,200, and the reply must pass the Zod schema or it is thrown away.
- **Per-IP rate limit.** 5 intake calls per IP per hour, stored as a salted hash of the IP, in a database counter.
- **Daily spend cap, in code.** Before each call the server atomically reserves an estimated $0.05 in the `llm_spend` table (one SQL `UPDATE ... WHERE micro_usd + amount <= cap`), so parallel requests cannot overshoot. After the call it settles the reservation to the cost OpenRouter reports. The cap is $5; the `LLM_DAILY_CAP_USD` env var can only lower it, and a test proves it cannot raise it. At the reserved rate this allows at most 100 calls a day.
- **Daily spend cap, at the provider.** The live OpenRouter key has a $5 per day limit set on the provider side, according to the session that created it (reported, not independently checked here). This is the second layer next to the database counter. TODO(owner): confirm the limit in the OpenRouter dashboard before submitting.
- **Fail closed.** If the cap is hit, the database is unreachable, the key is missing or the limiter errors, intake returns the manual-form fallback (HTTP 200 with a message, or 429 for rate limits and 413 for oversize text), never an error page. The manual form and all calculations keep working.

Latency: the LLM call has a hard 25 second timeout, after which the visitor sees the manual form. The engine is arithmetic over a few dozen registry rows, so it runs in the browser in well under a frame; there is no network wait for results. `/r/<id>` is one database read.

What is measured so far: the live intake runs recorded in PROMPTS.md (24 December, a smoke test and not an evaluation, on a free model) took 2.1 to 6.5 seconds each with reasoning off. Real cost per call has not been measured. The $0.05 reservation is a deliberately high estimate (about 1.5K prompt tokens, 500 input tokens and 1.2K output tokens at a pessimistic $5 / $25 per 1M); it is settled to the real cost the provider reports after each call. If the model is changed, re-measure cost and latency.

## What changes at 10,000 reports a day

10,000 reports a day is about 0.12 requests per second on average, perhaps ten times that at a peak. The engine, Vercel and Postgres handle that without redesign. What breaks, in order:

1. **The LLM cap is the first wall.** At most 100 intake calls a day fit under $5 at the reserved rate. If even a third of 10,000 visitors use intake, the cap is gone within the first hours and everyone else gets the manual form. That is the intended failure mode, but it hurts conversion. Changes: choose the cheapest model that passes the schema in live tests; cache by hash of the normalised input; shorten the prompt; raise the budget on purpose, through a reviewed code change and a matching provider limit, with a daily spend alert; give a per-IP daily quota rather than only an hourly one.
2. **Rate-limit writes.** Every guarded request writes one row in `rate_limits` through one SQL function. That is fine at this volume. At much larger volume, move counters to Redis (or Vercel's firewall rate limiting) and keep the SQL counter only for money.
3. **Storage growth.** Each report stores the workload and the full computed result as JSON. Measure the real row size before relying on it; then add a retention rule (for example delete reports nobody opened in 90 days) and an index on `created_at`.
4. **Open Graph images and report pages** are generated on request. Add caching headers or incremental regeneration so a link posted in a busy channel does not recompute the image for every crawler.
5. **Email.** Resend plan limits and sender reputation become the constraint. Move sending to a queue with retries, so a provider outage does not slow `/api/leads`, and keep `email_status` as the audit trail.
6. **Abuse.** Per-IP limits are weak against many IPs. Add a challenge (for example Cloudflare Turnstile) before the lead form and the intake endpoint, and alert on a rising rate of `failed` or `skipped` sends.
7. **Pricing data.** Prices change; at this scale a stale registry means wrong advice at volume. The registry is versioned (`PRICING_VERSION`) and every report records the version it used. Add a scheduled check of the official pricing pages that opens an issue when they move.

## Features added after the first version

- **What-if sliders** (`src/lib/what-if.ts`, `src/components/what-if.tsx`). Traffic, token size, cacheable share and batchable share can be moved on the results page. This only changes the input lines and runs the same deterministic engine again, in the browser, for three scenarios (conservative, expected, optimistic). No network call, no AI.
- **Usage CSV import** (`src/lib/import/usage-csv.ts`). An OpenAI or Anthropic usage CSV is parsed in the browser (nothing is uploaded) into form lines for the user to review. Providers do not publish the header row of their dashboard exports, so columns are matched by aliases built from their documented usage API field names, and the page shows which column was used for what. Limits: 2 MB and 50,000 rows.
- **Admin dashboard** (`/admin`, `src/lib/admin/auth.ts`, `src/app/api/admin/login/route.ts`). Shows leads, reports and LLM spend for the owner. It is off unless `ADMIN_DASHBOARD_SECRET` is set to 16 or more characters, so there is no default password and without the secret the page returns 404. The session cookie holds an HMAC of a fixed label, not the secret. This is the only place lead emails are shown, and it is not indexed.
- **Client or workflow name** (`src/lib/by-name.ts`). Each workload line can carry an optional private label, and results are also shown grouped by it. The label is not used by the cost maths and is not stored with a public report.
- **Real 404 for unknown reports.** The report page streams its data, so it would answer 200 even for a missing report. `src/proxy.ts` checks the id first and rewrites unknown ids to the not-found page with a real 404.

## Known limits

- Prices are list prices for short prompts. Gemini explicit-cache storage fees and long-context surcharges are not modelled (said on the results page).
- Savings from model switches depend on quality that only the user can test on their own prompts. Model placements are per task and sourced (MODEL_TIERS.md), but a placement is not a quality guarantee.
- The in-memory limit store used in local development and tests is per process. Production uses Supabase.
