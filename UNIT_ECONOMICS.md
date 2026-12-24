# Unit economics

> Every figure marked (A) is an assumption to be replaced with measured data. The 20% committed-capacity discount comes from the assignment brief. No customers or conversion data exist yet.

## What a converted customer is worth
- Typical converted customer: **$8,000/month at list price** (A), moved onto Meterline committed capacity. The four conversations in `CUSTOMER_CONVERSATIONS.md` all spend far less ($40 to $2,000 a month), so treat $8,000 as optimistic for early users; it describes the customer we want, not one we have met.
- Customer pays list less 20%: **$6,400/month revenue**, i.e. **$76,800 ACV**.
- Meterline's wholesale cost: 28% off list (A), so $5,760/month. Gross profit $640/month, **$7,680/year (10% gross margin on revenue)**.
- Expected life 24 months (A): **LTV (gross profit) ≈ $15,360**.

## Cost to run the tool
All-in cost per completed report, including the intake LLM call, hosting and email: **$0.02** (A, to be measured). A sales call costs about $120 of loaded time (1 hour at $60/hour, A).

## Funnel needed
Assumed rates (A):
- Report to "qualified" (savings ≥ $1,000/month): 5%
- Qualified to call booked: 15%
- Call to paying customer: 20%

Paying customers per report = 0.05 × 0.15 × 0.20 = **0.0015**, so 1 customer per ~667 reports.

## CAC per channel
Founder time valued at $50/hour (A). Reports are the Week 1-4 targets in GTM.md scaled to a month (A).

| Channel | Hours | Reports | Cost per report | Cost per customer (÷0.0015) |
|---|---|---|---|---|
| Show HN + X | 15 | 150 | $5.00 | $3,333 |
| Community posts | 15 | 100 | $7.50 | $5,000 |
| Direct DMs | 20 | 60 | $16.67 | $11,111 |
| Share loop, long-tail pages | 5 | 40 | $6.25 | $4,167 |

Add about $13 of tool cost and about $600 of call time (5 calls × $120) per customer. DMs reach higher-intent people, so their real conversion should beat 0.0015; that is untested.

## Break-even
A channel is profitable when cost per customer is below LTV ($15,360). The break-even conversion is cost per report ÷ LTV. For the worst channel (DMs): 16.67 ÷ 15,360 = **0.11% of reports becoming paying customers**, against an assumed 0.15%. That is a thin margin of safety (about 1.4x). The other channels break even at 0.03% to 0.05%. If the DM channel stays below 0.11%, stop it.

Stage floors if the other stages hold: qualified rate must stay above 3.6%, or call-to-paying above 14.5%.

## What must be true for $1M ARR in 18 months
- $1,000,000 ÷ $76,800 ACV ≈ **13 paying customers**.
- 13 × 667 reports ≈ **8,700 completed reports** in 18 months, about 480 a month. This is roughly 5x the Month-1 target.
- Needs about 435 qualified leads and about 65 calls booked in total (13 ÷ 0.20).
- Needs ACV to hold: if customers average $3,000/month list instead of $8,000, ARR per customer falls to $28,800 and about 35 customers are needed.
- Needs 24-month retention to resemble the assumption. Meterline's real wholesale discount is the largest unknown: at 20% wholesale instead of 28%, gross margin is zero.

## What the conversations change
At $300 to $2,000 a month, a savings figure above $1,000 a month is rare, so the 5% qualified rate is probably too high for this audience. The $3,000/month case above is the better planning case, and at that size about 35 customers are needed for $1M ARR. Four people is a small, personally reached sample, so this is a reason to test the assumption, not a measurement.

## Biggest risks
1. The wholesale discount (A) sets the margin; confirm it first.
2. Savings above $1,000 may be rarer than 5% among a free-tool audience.
3. Customers may take the report's advice and leave without calling.
