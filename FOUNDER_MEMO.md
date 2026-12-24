# Founder memo: Tokenwise

> **DRAFT for Mukul to review and approve.** Written by Claude from the repository only. It claims no users, customers, interviews or traction because none exist yet. Anything marked `TODO(owner)` is for Mukul to fill in or delete. Two-minute read.

## Who it is for
Founding engineers, first AI hires and CTOs at seed to Series A startups who pay an LLM API bill and have never checked whether it is too high. Secondary reader: the founder who gets the invoice and asks "is this normal?".

## What it does
Describe your workload in plain English or fill in a form. Tokenwise shows your current monthly spend, an optimised figure, and what each change contributes: cheaper model, routing, prompt caching, batch, committed capacity. Every figure comes from fixed formulas and a dated price list, and each line has a "How was this calculated?" section. AI is used only to turn plain English into form fields, and the tool works with AI off.

## What I learned from customers
Four anonymous conversations with people who pay for LLM APIs are written up in CUSTOMER_CONVERSATIONS.md, with their own quotes. They spend about $40 to $2,000 a month, well below the $8,000 a month planning figure in UNIT_ECONOMICS.md, and one led to a product change (client or workflow names per line, PR #29). `TODO(owner)`: add your own one-line takeaway; do not add quotes that are not in that file.

## Traction
None. The app is live at https://credex-ecru-phi.vercel.app. There are no measured users, reports or leads, and this memo should say so until that changes.

## Commercial potential
The idea is that a free report brings in teams with a real bill, and savings above $1,000 a month lead to a call with Meterline. The numbers behind that are assumptions, shown with their math in UNIT_ECONOMICS.md, not results. Nothing here has been tested with a paying customer.

## Technical trade-offs
- **Deterministic maths, AI only at intake.** Savings are never produced by a model, so they can be checked by hand. Cost: plain-English intake can misread a description, so the user reviews every extracted field first.
- **Versioned price list with a source per price.** Each report stores the price version, so old results can be reproduced. Cost: prices must be re-checked by hand and go stale.
- **No login.** Less friction, but no saved history across devices.
- **Hard spend cap on the LLM key, enforced in code.** When it is hit, intake falls back to the manual form instead of failing.
- **Sliders are a planning aid, not a forecast.** They reuse the same engine and change only the inputs.

## With 30 more days
1. Run real customer conversations and rewrite this memo from what people say.
2. Check the model-tier placements against a few real workloads.
3. Measure completed reports and call requests by channel, then decide which channel to keep.
4. Add alerts for price changes.
