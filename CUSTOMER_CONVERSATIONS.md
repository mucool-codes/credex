# Customer conversations

Four conversations with people who pay for LLM APIs. The brief asks for three; all four are included. Mukul spoke to each of them in person on 24 December 2026, for roughly 20 minutes each (their estimate). All four asked to stay anonymous because they are under NDAs at their companies, so they are labelled by role only, with no names or initials. Quotes are in the words Mukul recorded. The "My reading" paragraphs are my own analysis (drafted with Claude, my AI coding tool), not something the person said.

## 1. Founder, AI startup

**Stage:** small startup team with an existing product and paying customers.
**Approx. monthly LLM spend:** $300–$500, mainly OpenAI GPT-4.1 and occasionally Claude.

They chose GPT-4 for output quality and have not experimented much with cheaper models. They have already tried prompt optimisation, shorter context and caching, and still think they are overspending.

- "We're probably overspending because we haven't properly compared cheaper models."
- "We use expensive models even for tasks that probably don't need them."
- "It's difficult to know whether switching models will affect output quality."

**Most surprising thing:** they were already working on prompts but had never systematically compared model costs and performance.

**What it changed in the product:** nothing new was built. Their points match features that already existed: ranked cheaper options per line, and a trade-off sentence on each option, which is where the quality worry is addressed. My reading: the quality worry is the real blocker, so the results page should keep saying plainly that a switch needs testing on their own prompts before it is trusted.

## 2. Freelance AI developer

**Stage:** independent freelancer handling multiple client projects.
**Approx. monthly LLM spend:** $40–$80 across OpenAI, Gemini and Groq.

They choose models by performance and documentation, use smaller models for simple tasks where they can, and have no systematic cost process.

- "I don't mind spending money on APIs, but I hate paying for tokens that don't add value."
- "I usually choose whichever API is easiest to integrate."
- "For simple tasks, I don't need the most powerful model."

**Most surprising thing:** despite caring about API costs, they were not interested in paying for another subscription.

**What it changed in the product:** nothing new was built. It supports choices already made: the tool is free with no login, and a result under $50 a month gets an honest "not much to save" message instead of an invented number. My reading: at $40–$80 a month the saving is small in dollars, so this user is a source of word of mouth, not revenue.

## 3. Owner, AI agency

**Stage:** small agency with multiple active clients and recurring projects.
**Approx. monthly LLM spend:** $1,000–$2,000 across OpenAI, Anthropic and Gemini.

They have added caching and cut unnecessary calls, but have no central cost monitoring and cannot see spend per client.

- "Our biggest problem isn't just the API bill; it's knowing which client or workflow is responsible for it."
- "Some clients consume much more API usage than others."
- "We need to understand which workflows are driving our costs."

**Most surprising thing:** their biggest concern was allocating cost to individual clients, not simply lowering the total bill.

**What it changed in the product:** this one led to a real change, built after the conversation (PR #29). Each workload line now takes an optional client or workflow name, and the results page shows current cost, optimised cost and savings per name. Names stay in the browser and are removed before a shareable report is created, so client names never appear on a public page.

## 4. Founder, SaaS company

**Stage:** early-stage SaaS company with an existing product and users.
**Approx. monthly LLM spend:** $500–$800, mainly Anthropic Claude and OpenAI.

They chose their models for speed, reliability and output quality. They have tried prompt caching, shorter prompts and rate limits, but have no automatic model routing.

- "I want something that automatically picks the cheapest model that can still do the job properly."
- "We don't want to compromise response quality just to save money."
- "It would be useful if the system could automatically switch models depending on the task."

**Most surprising thing:** they preferred automatic cost optimisation over another analytics dashboard.

**What it changed in the product:** nothing new was built. The routing lever, which assumes a stated share of simple requests can go to a cheaper model, already existed, and quality floors per task type already stop it going below a sourced tier. My reading: the ask is for automation, which this free report does not do; it only tells them what routing could save. That gap is a reason a paid service like Meterline's is the natural next step.

## What these four tell me about the market

Their monthly spend ranges from about $40 to $2,000. That is far below the $8,000 a month typical customer assumed in `UNIT_ECONOMICS.md`, and below the $2,000+ band in `GTM.md`. Four people reached personally is not a sample of the market, so I treat this as a warning about the assumption, not proof against it. See those two files for the changes made.
