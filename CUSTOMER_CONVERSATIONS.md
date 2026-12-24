# Customer conversations

> **DRAFT. Not ready to submit.** The brief requires three real conversations, each 150–300 words, with name or initials, role, company stage, approximate monthly LLM spend, 3+ direct quotes, the most surprising thing, and what it changed in the product. Everything below comes from Mukul's own notes. Anything marked `TODO(owner)` is something only Mukul can supply. Nothing here is invented; the gaps are left as gaps.
>
> Word counts are not met yet and must not be padded. Fill the TODOs with what was actually said.

Four conversations were held with people who pay for LLM APIs. The brief needs three; the fourth is included in case one of the others cannot be completed.

## 1. AI startup founder

- **Name or initials:** TODO(owner)
- **Role:** Founder, AI startup
- **Company stage:** TODO(owner) (team size, funding, launched or not)
- **Approx. monthly LLM spend:** $300–$500
- **How we spoke:** TODO(owner) (call, chat or in person)
- **Providers and models:** OpenAI GPT-4.1, occasionally Claude.

**What they told me (my summary):** They chose GPT-4 for output quality and have not experimented much with cheaper alternatives. They have tried prompt optimisation, shorter context and caching, but think they are still overspending.

**Direct quotes:**
1. "We're probably overspending because we haven't properly compared cheaper models."
2. TODO(owner): exact words
3. TODO(owner): exact words

**Most surprising thing:** TODO(owner)

**What it changed in the product:** TODO(owner) to confirm. Honest candidate: this is the case the model-downgrade lever and the top-3 options per line already serve; it supports that feature but did not cause it, because it was built before this conversation was written up.

## 2. Freelance AI developer

- **Name or initials:** TODO(owner)
- **Role:** Freelance AI developer
- **Company stage:** Solo freelancer (TODO(owner): confirm)
- **Approx. monthly LLM spend:** $40–$80
- **How we spoke:** TODO(owner)
- **Providers:** OpenAI, Gemini and Groq, depending on the project.

**What they told me (my summary):** They pick models by performance and documentation, and try to use smaller models for simple tasks, but have no systematic cost-optimisation process.

**Direct quotes:**
1. "I don't mind spending money on APIs, but I hate paying for tokens that don't add value."
2. TODO(owner): exact words
3. TODO(owner): exact words

**Most surprising thing:** TODO(owner)

**What it changed in the product:** TODO(owner). Note: at $40–$80 a month this person is below the $50 honest-message threshold at the low end, which matches the "tell me when prices drop" path already in the product. Say so only if that is what you took from the call.

## 3. AI agency owner

- **Name or initials:** TODO(owner)
- **Role:** Owner, AI agency
- **Company stage:** TODO(owner) (team size, number of clients)
- **Approx. monthly LLM spend:** $1,000–$2,000
- **How we spoke:** TODO(owner)
- **Providers:** OpenAI, Anthropic and Gemini across several client projects.

**What they told me (my summary):** They have added caching and cut unnecessary calls, but have no central cost monitoring and cannot see spend per client.

**Direct quotes:**
1. "Our biggest problem isn't just the API bill; it's knowing which client or workflow is responsible for it."
2. TODO(owner): exact words
3. TODO(owner): exact words

**Most surprising thing:** TODO(owner)

**What it changed in the product:** Proposed, not yet built: let each workload line carry a name (client or workflow) and show it in the per-line breakdown. Do not keep this sentence unless that change ships, or reword it to say it was considered.

## 4. SaaS founder

- **Name or initials:** TODO(owner)
- **Role:** Founder, SaaS company
- **Company stage:** TODO(owner)
- **Approx. monthly LLM spend:** $500–$800
- **How we spoke:** TODO(owner)
- **Providers:** Anthropic Claude and OpenAI, chosen for speed, reliability and quality.

**What they told me (my summary):** They have tried prompt caching, shorter prompts and rate limits, but have no automatic model routing.

**Direct quotes:**
1. "I want something that automatically picks the cheapest model that can still do the job properly."
2. TODO(owner): exact words
3. TODO(owner): exact words

**Most surprising thing:** TODO(owner)

**What it changed in the product:** TODO(owner) to confirm. Honest candidate: supports the routing lever, which already existed.

---

## Assumptions these conversations bear on (for review, not yet edited)

- `UNIT_ECONOMICS.md` assumes a typical customer at $8,000/month list. The four people here spend roughly $40 to $2,000 a month. That does not prove the assumption wrong (these are small, easy-to-reach teams), but it is evidence the real early user is far smaller. See the coordinator note for suggested edits.
- `GTM.md` targets seed-to-Series A teams at $2k–$30k/month. None of the four fits that band.
