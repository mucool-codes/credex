# GTM: how Tokenwise gets its first 100 users

> "Tokenwise" is the working product name, not yet confirmed; search and replace to rename. All numbers below are targets or assumptions, not results. No users exist yet.

## Exact target user
**Founding engineer, first ML/AI engineer, or CTO at a seed-to-Series A startup (5 to 40 people)** with an LLM feature in production and an API bill of roughly $2k to $30k a month (assumption). They chose one model at launch and nobody has revisited it. Secondary user: the founder-CEO who gets the invoice and asks "is this normal?".

> Note from four early conversations (`CUSTOMER_CONVERSATIONS.md`): the people Mukul reached spend $40 to $2,000 a month, below the band above. Smaller teams and agencies are easier to reach and talk freely, but may rarely reach Meterline's $1,000/month threshold. Treat the $2k to $30k band as the target, and small teams as an audience that shares the tool.

## The moment they need it
- The invoice jumps month over month, or free startup credits are about to run out.
- A finance lead, investor or co-founder asks why gross margin is falling.
- A new cheaper model ships and they wonder whether it would do the job.

Searches: "reduce OpenAI bill", "LLM cost calculator", "gpt vs claude cost per request", "prompt caching savings", "batch API discount", "cheapest model for classification".

## Where they already are
- Hacker News (Show HN), r/LLMDevs, r/LocalLLaMA, r/SaaS, Indie Hackers.
- Latent Space and MLOps Community Discord/Slack servers, Hugging Face Discord.
- X: a hand-built list of ~100 AI engineers and indie founders who post about API costs.
- Newsletters to pitch: TLDR AI, Ben's Bites, Latent Space (submission rules unchecked; confirm before pitching).

## Why existing tools do not already cover this
Checked in docs, 2026-12-24: LiteLLM's cost-tracking page covers spend per key, user, team and budgets, but does not recommend cheaper models or compute caching/batch savings ([docs](https://docs.litellm.ai/docs/proxy/cost_tracking)). Helicone's gateway needs you to re-point your base URL before it shows anything ([docs](https://docs.helicone.ai/)). OpenRouter's pricing page states provider pass-through pricing; its routing needs an account. Gaps I target:
1. **Zero integration:** estimate savings before changing any code.
2. **Lever maths:** caching, batch, routing and downgrade combined without double counting, order shown.
3. **Honest "do nothing":** under $50/month the tool says so.

## First 100 users in 30 days, no paid budget
"User" means a completed report. Targets:

| Week | Action | Target reports |
|---|---|---|
| 1 | Show HN plus an X thread with a real example report; reply to every comment | 35 |
| 2 | Value-first posts in 5 communities (a worked cost breakdown, link at the end); no spam | 25 |
| 3 | 40 hand-written DMs to founders/CTOs who publicly complained about API costs, each with a prefilled report for their stack | 20 |
| 4 | Long-tail pages ("gpt vs claude cost for support bots") and the share loop (each public report carries "Analyze your own AI costs") | 20 |

Every link carries UTM parameters so each channel's completed-report and lead counts are measured, and week 4 effort goes to the best channel.

## One channel only Meterline could use
Meterline runs a routing gateway, so once it has opted-in customers it can publish a monthly **LLM price-performance index** from aggregated, anonymised routing data. A calculator vendor has no such data. This is not available at launch.

## Good week-1 numbers (targets)
- 300 unique visitors, 100+ reports started, 60+ completed.
- 15%+ of completed reports leave an email.
- 5% of reports show $1,000+/month savings.
- 1 call booked. Zero would tell me the offer or audience is wrong.
