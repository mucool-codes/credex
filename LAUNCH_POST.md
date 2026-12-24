# Launch post (draft, not published)

> **Not published anywhere.** Written for Mukul to edit and post if and when they choose. It makes no claims about users, results or testimonials. Post only after the live URL and the plain-English intake are confirmed working.

**Title option for Show HN or Reddit:** Show HN: A free calculator that shows what your LLM bill could be

---

I built a free tool called Tokenwise (live: https://credex-ecru-phi.vercel.app) as part of a web development internship assignment for Credex. It is made for the fictional company Meterline from the brief.

Many teams pick one model at launch and never revisit the choice. Tokenwise lets you describe your usage, either in plain English or in a form. It then shows your current monthly spend, an optimised figure, and how much each change contributes.

**What it does**
- Covers OpenAI, Anthropic, Google, Mistral, DeepSeek and a hosted open-weight model.
- Compares a cheaper model, routing part of your traffic, prompt caching, batch and committed capacity.
- Applies the levers in a fixed order so savings are not counted twice, and shows that order.
- Has three scenarios (conservative, expected, optimistic) and sliders for traffic, token length, cacheable share and batch share, so you can plan ahead.
- Gives each report a public link with no email or company on it.

**Choices I made**
- The maths is plain code. AI is used for one thing only: turning your description into form fields, which you review before anything is calculated.
- Every price has a source link and a check date. Open "How was this calculated?" under any result to repeat the figures by hand.
- If your possible saving is under $50 a month, it says so instead of inventing a number.
- No login.

**Limits you should know about**
- Prices are list prices for short prompts. Long-context surcharges and some cache storage fees are not modelled.
- Model quality tiers are my placements from public sources, not a guarantee for your workload. Test before you migrate.
- It is new and has no track record. The numbers are estimates, not quotes.

I would like feedback on two things: is any price or assumption wrong, and was anything confusing? The source is at https://github.com/mucool-codes/credex.
