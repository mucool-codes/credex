# MODEL_TIERS.md

Tiers decide which model changes the engine may recommend. They are set **per task type**, not per model, and every placement links to the provider page it rests on. The data lives in `src/lib/pricing/placements.ts`; this file is generated from the same facts.

## Rules the engine follows
1. **No sourced placement, no recommendation.** A model is only suggested for a task if a row below places it for that task. Missing rows are intentional.
2. **Placements are within one vendor's range.** Provider pages say how a vendor's own models relate. They do not prove that two vendors' models perform the same, and several are the vendor's own marketing. So a line marked "must stay frontier" is only offered models from the *same provider* at flagship tier for that task.
3. **Lines that are "good enough" or "cheapest" may move across vendors**, to a model whose sourced tier for that task meets the floor below. This is the weakest part of the evidence: the results page tells users to test on their own prompts, and a placement is not a quality guarantee.
4. **"Must stay frontier" never routes any traffic to a lower tier.** Routing sends part of the traffic to a cheaper tier, which that requirement forbids, so routing is skipped for those lines and the output says so.
5. A switch is only recommended if it saves at least 10% against the current model with the same levers, and is not more expensive at list price.
6. The user's current model, if it has no placement for the task, is treated at its generic family tier (flagship, mid or small, from price order). That generic tier is only used to describe what they already run, never to recommend.

## Minimum tier per task type (judgment, no external source)
| Task type | "Good enough" floor | "Cheapest that works" floor | Reason |
|---|---|---|---|
| Chat | mid | small | Tone and instruction following degrade first in small models. |
| Classification / extraction | small | small | Narrow, well-specified tasks. |
| Summarisation | small | small | Same, but test long inputs. |
| Code generation | mid | mid | Wrong code is costly. |
| RAG / Q&A | mid | small | Faithfulness to retrieved context matters. |
| Agentic / multi-step | mid | mid | Errors compound across steps. |

The floors are my judgment, not sourced. Routing shares per task (`src/lib/engine/assumptions.ts`) are assumptions too.

## Sourced placements
"Inferred" in the last column marks where the reading goes beyond the page's words. Pages marked as stored copies were read through a page reader that returns cached copies; re-open each link before submitting.

| Model | Tier | Tasks | Source | What the source says, and what was inferred |
|---|---|---|---|---|
| anthropic/fable-5.2 | flagship | all six | https://platform.claude.com/docs/en/about-claude/models/overview | Anthropic: "For demanding reasoning and long-horizon agentic work". Inferred: the family's top model is flagship for every task. |
| anthropic/opus-5.6 | flagship | code_generation, agentic, rag_qa, summarisation | https://platform.claude.com/docs/en/about-claude/models/overview | Anthropic: "For long-running agentic coding and knowledge work". Inferred: knowledge work covers RAG Q&A and summarisation. Not placed for chat or classification. |
| anthropic/sonnet-5.6 | mid | all six | https://platform.claude.com/docs/en/about-claude/models/overview | Anthropic: "The best combination of speed and intelligence". Inferred: general-purpose mid tier. |
| anthropic/haiku-5.5 | small | classification_extraction | https://platform.claude.com/docs/en/about-claude/models/overview | Anthropic: "For high-volume, latency-sensitive tasks such as classification, extraction, and routing". Not placed for other tasks. |
| openai/gpt-6.3-astra | flagship | all six | https://developers.openai.com/api/docs/models | OpenAI: "Our flagship model for your hardest projects", for complex reasoning and coding. Inferred: flagship for every task. |
| openai/gpt-6.2-sol | mid | all six | https://developers.openai.com/api/docs/models | OpenAI: "Our go-to model for everyday work, from coding to powering agents at scale"; balances intelligence and cost. |
| openai/gpt-6.1-terra | mid | chat, summarisation, agentic | https://developers.openai.com/api/docs/models | OpenAI: "A fast, efficient model for visual reasoning, precise computer use, and clear, natural writing". Inferred: writing covers chat and summarisation; computer use covers agentic. |
| openai/gpt-6-luna | small | classification_extraction | https://developers.openai.com/api/docs/models | OpenAI: "Our most efficient model for focused, high-volume tasks". Inferred (page does not name classification): focused high-volume work fits classification and extraction. |
| google/gemini-4-carbon | flagship | code_generation, agentic, rag_qa | https://deepmind.google/models/model-cards/gemini-4-carbon/ | Google model card: built for "tasks that test the limits of a model's intelligence", multi-step coding, high-precision knowledge work, multi-agent engineering. |
| google/gemini-3.8-flash | mid | code_generation, agentic, rag_qa | https://ai.google.dev/gemini-api/docs/models | Google: its most intelligent Flash model, for long-horizon software engineering, autonomous agents and enterprise workflows. Page is a stored copy dated 2026-11-02. |
| google/gemini-3.5-flash-lite | small | classification_extraction | https://ai.google.dev/gemini-api/docs/models | Google: the fastest and most cost-effective 3.5 model, for high-throughput execution. Inferred (page does not name classification). Stored copy dated 2026-11-02. |
| mistral/large-4 | flagship | code_generation, agentic | https://docs.mistral.ai/models/overview | Mistral: "Our most capable model for agentic coding and cybersecurity". |
| mistral/5-flash | mid | code_generation, agentic | https://docs.mistral.ai/models/overview | Mistral: balances "frontier intelligence, speed, and cost for agentic and coding workloads". |
| mistral/5-nano | small | agentic | https://docs.mistral.ai/models/overview | Mistral: "built for high-volume, latency- and cost-sensitive reasoning and agentic tasks". |
| groq/gpt-oss-120b | mid | chat, code_generation, agentic | https://console.groq.com/docs/model/openai/gpt-oss-120b | Groq: "ideal for advanced research, autonomous tools, and agentic applications"; lists coding, agentic and multilingual assistant uses; SWE-Bench Verified 62.4%. No comparison with other vendors is given. |

## Models with no placement (never recommended)
- `anthropic/haiku-5.5` for anything except classification and extraction; `anthropic/opus-5.6` for chat and classification.
- `groq/gpt-oss-20b`, all `deepseek/*` and all `together/*`: no page describing their intended use was found (DeepSeek's pricing page lists specs only; Together's page lists tags, not use cases). They are still priced so users can enter them as their current model. Placements can be added if official guidance is published.
- `google/gemini-4-carbon` and the Gemini 3.x models for chat, summarisation and classification (except Flash-Lite for classification): the sources do not mention those tasks.
- Google's public models page (stored copy dated 2026-11-02) did not list Gemini 4 Carbon; the Carbon placement rests on its DeepMind model card.

## Provider coverage against the brief
The brief asks for flagship, mid and small per provider. By evidence: Anthropic, OpenAI, Google and Mistral have all three for at least one task. Groq has only a mid model with a placement. DeepSeek and Together have none placed, so they appear in the form but are never suggested. I prefer this to inventing tiers.
