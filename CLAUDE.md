# CLAUDE.md — Hard rules for this project

Project: free "LLM Cost Optimizer" web app for the fictional company Meterline (Credex Web Development Intern assignment, Round 1).
These rules apply to every person and every AI tool that touches this repo. Where a rule says "automatic rejection", the brief checks it, often by script.

## 1. Honesty (non-negotiable)
1. **Never backdate commits.** No `GIT_AUTHOR_DATE` / `GIT_COMMITTER_DATE` tricks, no history rewriting to fake spread. The brief checks `git log` against BUILD_LOG.md.
2. **BUILD_LOG.md entries are true.** One entry per day for all 6 days, using the exact format below. A day off is `Hours worked: 0` plus a one-line reason. A late start is written down as a late start.
3. **CUSTOMER_CONVERSATIONS.md is real or empty.** Three real 10–15 minute conversations with people who pay for LLM APIs. Never invent people, quotes or spend. Invented interviews are instant rejection. If fewer than three happened, say so; do not pad.
4. **RETRO.md reflects what actually happened**, including how AI coding tools were used (disclosure is required). Self-ratings are the owner's own.
5. **Every price and benchmark cites a source.** No number from memory. If a price cannot be verified on an official page, do not ship it.
6. **Savings are never invented.** Under $50/month or already efficient: say so, and offer the "tell me when prices drop" signup. Mocked social proof must be labelled "mocked".
7. When ambiguity appears, make a reasonable assumption and write it in BUILD_LOG.md. The brief allows no questions to Credex during the week.

## 2. Required files (exact names, repo root, plain Markdown)
Missing any file = automatic rejection. Names are case-sensitive.

| File | Must contain |
|---|---|
| `README.md` | 2–3 sentences (what, who for); 3+ screenshots; demo video link; quick start (install, run locally, deploy, env vars); **Decisions** section with 5 trade-offs; deployed URL |
| `ARCHITECTURE.md` | Mermaid or ASCII system diagram; data flow from plain-English input to final report; why this stack; how LLM cost and latency are bounded; what changes at 10,000 reports/day |
| `BUILD_LOG.md` | Format below, 6 days |
| `RETRO.md` | 5 questions, **150–400 words each** (hardest bug; decision reversed; intake prompt evolution with one breaking input; AI tool use incl. one time it was wrong; 1–10 self-ratings on discipline, code quality, design sense, problem-solving, product thinking with one sentence each) |
| `TESTS.md` | Every automated test: file, what it covers, how to run. Min 8 tests: 5+ on the cost engine (one proving levers are not double-counted), 2+ on LLM-output validation |
| `.github/workflows/ci.yml` | Lint, type-check, test on every push to `main`. Latest commit must be green |
| `PRICING_SOURCES.md` | Every price in the engine, official URL, date checked (format below) |
| `MODEL_TIERS.md` | Quality tiers per task type, a source per placement, notes on where judgment was used |
| `PROMPTS.md` | Full LLM prompts and output schema, why written that way, what did not work |
| `GTM.md` | **300–700 words.** Exact target user (job title + company stage); trigger moment and search terms; specific communities/newsletters/Discords/X lists; concrete plan for first 100 users in 30 days at no paid budget; one channel only Meterline could use; good week-1 numbers |
| `UNIT_ECONOMICS.md` | **300–700 words.** Customer value (margin and contract-size assumptions); CAC per GTM channel; report → call → paying conversion needed to be profitable; what must be true for $1M ARR in 18 months; show the math |
| `CUSTOMER_CONVERSATIONS.md` | 3 real conversations, **150–300 words each**: name/initials, role, company stage, approx monthly LLM spend, 3+ direct quotes, most surprising thing, what it changed in the product |
| `LANDING_COPY.md` | Hero headline (**≤10 words**), subheadline (**≤25 words**), primary CTA, social proof block (labelled mocked), FAQ with 5 real questions including "Is my data stored?" and "How accurate is this?" |
| `METRICS.md` | **200–500 words.** North Star metric and why; 3 input metrics; what to instrument first; the number that would change direction. Not daily active users |

Exact formats:

```
## Day 1 — YYYY-MM-DD
**Hours worked:** X
**Shipped today:** ...
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...
```

```
## Anthropic
- <model>: input $X / output $Y per 1M tokens — <pricing URL> — checked YYYY-MM-DD
- Prompt caching: write $X / read $Y per 1M tokens — <URL> — checked YYYY-MM-DD
```

Word limits are checked: count words before committing any file with a limit.

## 3. Product scope (all six MVP features required)
1. **Workload input.** Providers: OpenAI, Anthropic, Google (Gemini), Mistral, DeepSeek, plus at least one hosted open-weight model (e.g. Llama on Groq or Together). Each provider has flagship, mid-tier and smallest model, current as of submission week. Multiple lines per workload. Per line: provider+model, requests/month, avg input and output tokens, task type (chat, classification/extraction, summarisation, code generation, RAG/Q&A, agentic/multi-step), quality requirement ("must stay frontier", "good enough is fine", "cheapest that works"), repeated-prefix share, share that can wait 24h. **Form state persists across reloads.**
2. **Plain-English intake.** LLM → structured lines, JSON output validated against a schema in code. User reviews and edits extracted fields before any cost is calculated; inferred values are marked. On failure, timeout or invalid data: fall back to the manual form with a clear message. The tool must work with AI off.
3. **Cost engine.** Per line: current cost, downgrade, prompt caching (each provider's real cache pricing), batch, routing (state assumed split and why), committed capacity (flat 20% off list, stated). Levers must not double-count; show and justify the order applied.
4. **Results page.** Big headline numbers (current monthly, optimised monthly, annual savings); per-line breakdown with one-sentence reason; top-3 model options per line (price, tier, trade-off); chart of each lever's contribution; Meterline surfaced prominently above $1,000/month savings; honest message under $50/month. Visually polished: this is the screenshotted page.
5. **Lead capture + abuse protection.** Email asked only *after* results. Optional company, role, spend band. Stored in a real backend. Transactional email (Resend/Postmark/SES) with report link. Per-IP rate limiting on lead form and LLM endpoint, max input length, hard daily spend cap on the LLM key. Document choices and cap-hit behaviour.
6. **Shareable URL.** Unique public URL per report; email and company stripped from the public version; dynamically generated Open Graph image showing the savings figure; Twitter/X card tags.

No login is ever required.

**Bonus** (usage CSV import, live spot-check, price-change alerts, embeddable widget, launch post) only after all six MVP features work end to end in production. Anything half-working is left out of the submission.

## 4. Technical hard rules
- **AI only where it helps.** The LLM is used for plain-English intake only. All cost calculation and recommendations are deterministic code. Never call an LLM in the cost engine or recommendation path.
- **No secrets** in the repo, git history, or client bundle. `.env*` is git-ignored; ship `.env.example` with names only. LLM and email calls run server-side only. Never paste keys into chat.
- **Cost safety:** a visitor must never be able to run up more than **$5/day** on the LLM key. Enforce in code (counter in the database) *and* with a provider-side limit. Fail closed: when the cap is hit, intake returns the manual-form fallback, not an error page.
- **Bounded input:** hard max length on every free-text field, validated server-side. Rate limit per IP on the LLM endpoint and lead form.
- **Privacy:** public report pages and OG images never expose email, company name, or any lead field.
- **Stack** (proposed, confirm in ARCHITECTURE.md): Next.js + TypeScript (strict), Tailwind + shadcn/ui, Supabase, Resend, Zod for schema validation, Vitest, GitHub Actions, Vercel. TypeScript strongly preferred; plain JS needs a written reason.
- **Forbidden:** website builders (Wix, Webflow, Framer, Bubble); prebuilt dashboard templates; private or closed-source dependencies.
- **Lighthouse (mobile, deployed URL):** Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90. Run it before submitting.
- **Accessibility:** semantic HTML, labelled inputs, visible focus, sufficient contrast, keyboard-operable forms, chart has a text alternative.
- **Deployment:** live on Vercel (or similar) and reachable without login. Localhost does not count.

## 5. Git hygiene
- Public GitHub repo. Everything in section 2 lives at the repo root.
- Work on a branch, open a PR, merge to `main`. Small PRs with one purpose each.
- **Conventional Commits:** `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`. Messages are specific ("fix: fall back to manual form when intake JSON fails schema"). Never "update", "wip", "stuff".
- Commit on as many distinct calendar days as truthfully possible. The brief wants commits on **5+ distinct days** (`git log --pretty=format:"%ad" --date=short | sort -u | wc -l`). If the real calendar can't reach that, do not fake it; document the late start in BUILD_LOG.md.
- Never force-push `main`. Never rewrite published history.
- `main` must be green before submission: lint, type-check, tests all pass in CI.

## 6. Tests
- At least 8 automated tests, listed in TESTS.md and runnable with one command (`npm test`).
- Cost engine: ≥5, including one that proves a lever is not double-counted (e.g. caching on a model that is being replaced contributes nothing).
- LLM output validation: ≥2 (valid output accepted; malformed, out-of-range or extra-field output rejected and triggers fallback).
- Fix or delete a failing test only with a reason; never skip or disable one to get green.

## 7. Deliverables checklist (Google Form, all required)
1. Public GitHub repo URL
2. Live deployed URL (reachable, no login)
3. All files in section 2 present and meeting their limits
4. Demo video link (also linked from README.md)

**Deadline:** brief release date + 6 days, **11:59 PM IST**. Late submissions are not reviewed. Aim to submit with at least 30 minutes spare.

## 8. How Claude should work in this repo
- Read this file first. If a request conflicts with a rule here, say so and follow the rule.
- Do not fabricate: conversations, quotes, metrics, self-ratings, build-log hours, benchmark results, or prices. Leave a clearly marked `TODO(owner)` for things only Mukul can supply.
- Prefer small, reviewable changes with tests. Do not generate the whole codebase in one shot; the reviewers can tell.
- Keep the owner's voice in RETRO.md and CUSTOMER_CONVERSATIONS.md; draft structure only, the content must come from the owner.
- Disclose AI tool use accurately in RETRO.md.
- Round 2 and interviews include a code walkthrough: write code the owner can explain.
