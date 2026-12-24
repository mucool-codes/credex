# Tokenwise: LLM Cost Optimizer by Meterline

Tokenwise is a free web tool that takes a description of how a team uses LLM APIs and shows, in dollars, how much they could save and which changes to make first. It is built for engineers and founders who pay an LLM bill and want to know if it is too high, and it is made by Meterline, the fictional company in the assignment brief that helps teams cut LLM spend.

- **Deployed URL:** https://credex-ecru-phi.vercel.app (no login needed)
- **Demo video (about 95 seconds, captioned, no voiceover):** https://credex-ecru-phi.vercel.app/demo.mp4 (also in this repo as [public/demo.mp4](public/demo.mp4)). It is a real screen recording of the live site (Playwright-driven Chromium, 1280x720, captions added in the page), showing: plain-English intake, reviewing inferred fields, results with the lever chart and top options, the what-if sliders, email capture (address blurred), a public shared report and its preview image.
- **Source of every price:** [PRICING_SOURCES.md](PRICING_SOURCES.md). Nothing in the tool is a price from memory.

## Screenshots

Captured from the live site on 2026-12-24, after the frontend redesign, at 1280 px and 390 px wide. The shared report is a real report made from the example "Customer support chatbot" workload.

| | Desktop | Mobile |
|---|---|---|
| Workload form and plain-English box | ![Workload form on desktop](docs/screenshots/desktop-form.png) | ![Workload form on mobile](docs/screenshots/mobile-form.png) |
| Results: headline numbers and lever chart | ![Results on desktop](docs/screenshots/desktop-results.png) | ![Results on mobile](docs/screenshots/mobile-results.png) |
| Shared public report | ![Shared report on desktop](docs/screenshots/desktop-public-report.png) | ![Shared report on mobile](docs/screenshots/mobile-public-report.png) |

## Lighthouse

Lighthouse 13, default mobile run (simulated slow 4G, mid-range phone), 2026-12-24, after the frontend redesign (new palette, Hanken Grotesk, CSS scroll animations) and the earlier sliders, CSV import, name field and admin dashboard.

| Page | Performance | Accessibility | Best Practices |
|---|---|---|---|
| Live URL `/` (https://credex-ecru-phi.vercel.app), two runs | 94 and 95 | 100 | 100 |
| Live shared report `/r/<id>` (made from the example workload) | 99 | 100 | 100 |

The results view appears after you press Calculate, so Lighthouse cannot load it directly; I checked it by hand at 390 px (no horizontal overflow, tables stack into readable blocks). The shared report row is a live report I created from the example workload while testing the redesigned flow; it holds workload numbers only.

## What it does

1. **Describe your usage** with a form (several lines per workload: provider and model, requests per month, average input and output tokens, task type, quality requirement, repeated-prefix share, share that can wait 24 hours), or type a plain-English description and let an LLM fill the form for you to review. The form is saved in your browser and survives a reload.
2. **See the savings.** Per line and in total: current monthly cost, optimised monthly cost, annual savings, why, the top three model options with their trade-offs, and a chart of what each lever (downgrade, routing, caching, batch, committed capacity) contributes.
3. **Try what-ifs.** Sliders on the results page change traffic, token size, cacheable share and batchable share and re-run the same engine for conservative, expected and optimistic cases.
4. **Name lines.** Each line can have an optional client or workflow name, and results are grouped by name (private to you; not stored on public reports).
5. **Import usage.** An OpenAI or Anthropic usage CSV can be loaded into the form in the browser; nothing is uploaded, and you review the lines before any cost is shown.
6. **Share or save the report.** A public link per report (no email or company on it, with a dynamic Open Graph image showing the savings) and an optional email with the link, asked for only after the results.

The tool works with AI off: if the LLM is unavailable, over its budget or returns something invalid, you get the manual form and a message saying so.

## Quick start

Requires Node.js 22 and npm.

```bash
git clone https://github.com/mucool-codes/credex.git
cd credex
npm install
cp .env.example .env.local   # then fill in what you need, see below
npm run dev                  # http://localhost:3000
```

The calculator, form and results work with no environment variables at all. Plain-English intake needs the OpenRouter variables; the share link, lead capture and email need Supabase and Resend.

Checks (the same ones CI runs):

```bash
npm run lint
npm run typecheck
npm test            # 83 tests in 14 files, see TESTS.md
npm run build
```

### Environment variables

Names only are committed in `.env.example`. Never put real values in the repo. All of these are read on the server only, except the site URL.

| Name | Used for | Required for |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Absolute links in emails and share URLs, for example `https://your-app.vercel.app` | Email links |
| `SUPABASE_URL` | Supabase project URL | Share links, leads, rate limits, spend cap |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side database access (bypasses row level security, never sent to the browser) | Same |
| `RESEND_API_KEY` | Sending the report email | Email |
| `EMAIL_FROM` | Sender address on a domain verified in Resend | Email |
| `OPENROUTER_API_KEY` | The one LLM key used for plain-English intake | Intake |
| `OPENROUTER_MODEL` | The model id intake calls, for example one chosen after live testing | Intake |
| `LLM_DAILY_CAP_USD` | Daily LLM spend cap. Can only lower the built-in $5 ceiling | Optional |
| `RATE_LIMIT_SALT` | Salt for hashing IPs in rate-limit keys | Recommended |
| `ADMIN_DASHBOARD_SECRET` | Password (16+ characters) for the private `/admin` page. Leave unset to switch the page off (it then returns 404) | Optional |

With Supabase unset, rate limiting and the spend cap fail closed in production, so intake falls back to the manual form and sharing is switched off. In local development an in-memory store is used instead.

### Deploy

1. **Database.** Create a Supabase project and run `supabase/migrations/0001_init.sql` in the SQL editor. It creates the `reports`, `leads`, `rate_limits` and `llm_spend` tables and the atomic functions behind the limiter and the cap. Row level security is on with no policies.
2. **Email.** Create a Resend account. To email anyone other than yourself, verify a sending domain and use an address on it as `EMAIL_FROM`.
3. **LLM.** Create an OpenRouter key, set a spending limit of $5/day or less on it in the OpenRouter dashboard, and pick the model.
4. **Vercel.** Import the GitHub repo, add the variables above in Project Settings, deploy. Set `NEXT_PUBLIC_SITE_URL` to the production URL and redeploy.
5. **Check it.** Run Lighthouse on the mobile deployed page (targets: Performance 85+, Accessibility 90+, Best Practices 90+) and try the intake, share and email paths with real values.

## How it is built

See [ARCHITECTURE.md](ARCHITECTURE.md) for the diagram, data flow, and what changes at 10,000 reports a day. In short: Next.js (App Router) with strict TypeScript and Tailwind, Zod for every validation, Supabase Postgres behind server-only API routes, Resend for email, OpenRouter for the one LLM call, Vitest and GitHub Actions for tests and CI, Vercel for hosting.

## Decisions

Five trade-offs I made, and what each one cost.

1. **The LLM only reads; deterministic code decides.** The model turns plain English into form lines and nothing else. Every cost, saving and recommendation is arithmetic over a versioned price table, so the same input always gives the same answer, tests can check it by hand, and a hallucination cannot invent savings. Cost: the intake is only as good as the model's guesses, so every guessed value is marked and the user must review before anything is calculated.
2. **Levers apply in a fixed order, each on what the last one left.** Downgrade, routing, caching, batch, then committed capacity. This stops savings overlapping (you cannot cache on a model you have already replaced) and makes the total add up exactly. Cost: the order is a judgment call, and a different order would split the same total differently between levers. The order and the reason for it are shown to the user.
3. **No placement source, no recommendation.** A model is only suggested for a task if a provider page places it for that task ([MODEL_TIERS.md](MODEL_TIERS.md)); "must stay frontier" lines only see models from the same provider and are never routed to a lower tier. Cost: fewer options and fewer savings shown, and no cross-vendor claims. I chose a smaller honest number over a bigger doubtful one.
4. **Fail closed on cost, open on the product.** The $5/day cap is a database counter reserved atomically before each call, with per-IP limits and input bounds. If anything in that chain is down, intake switches itself off and the manual form still works. Cost: during an outage or after the cap is hit, some visitors lose the AI helper. The cap also limits how many visitors can use it per day (about 100 calls at the reserved rate).
5. **Small server-only plumbing over SDKs and a login.** No user accounts, a ~50 line Supabase REST client with the service key kept on the server, and a report link that is the only way to see a report. The server recomputes a report from the workload lines instead of trusting the browser's numbers. Cost: no "my reports" page, no editing a report after sharing, and anyone with the link can see it (it holds no contact details).

More detail: [PROMPTS.md](PROMPTS.md) (the intake prompt and schema), [PRICING_SOURCES.md](PRICING_SOURCES.md), [MODEL_TIERS.md](MODEL_TIERS.md), [TESTS.md](TESTS.md), [BUILD_LOG.md](BUILD_LOG.md), [RETRO.md](RETRO.md), [GTM.md](GTM.md), [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md), [METRICS.md](METRICS.md), [LANDING_COPY.md](LANDING_COPY.md).

## Bonus features

All six required features come first; these were added after they worked in production: what-if sliders, usage CSV import, and a password-protected admin dashboard (`/admin`, off unless `ADMIN_DASHBOARD_SECRET` is set). FOUNDER_MEMO.md and LAUNCH_POST.md are drafts for the owner to review. Nothing half-working is included.

## Status

What is live and what is not yet is tracked in [BUILD_LOG.md](BUILD_LOG.md). Not done: a live recheck of every price on the providers' own pages (PRICING_SOURCES.md says so) and a larger test of the intake prompt than the smoke runs in PROMPTS.md. [RETRO.md](RETRO.md) is written. [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) is written; the people are anonymous at their request.
