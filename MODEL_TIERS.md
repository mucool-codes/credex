# MODEL_TIERS.md

Tiers drive which downgrades the engine will suggest. Providers do not publish "tier" labels in a standard way, so every placement below is a judgment call with a source for the facts it rests on (price and model naming on the pricing pages in PRICING_SOURCES.md). No benchmark numbers are used. None of this guarantees quality on your workload: the results page tells users to test on their own prompts.

## Placements
| Provider | Flagship | Mid | Small | Source and judgment |
|---|---|---|---|---|
| Anthropic | Fable 5.2, Opus 5.6 | Sonnet 5.6 | Haiku 5.5 | Anthropic's pricing page lists these as its latest models in descending price. Opus 5.6 is placed flagship because it is Anthropic's second-priciest current model and is described as a top model; judgment. |
| OpenAI | GPT-6.3 Astra | GPT-6.2 Sol, GPT-6.1 Terra | GPT-6 Luna | The pricing page does not label tiers; placed by price order ($8, $2, $1, $0.10 input). Judgment. |
| Google | Gemini 4 Carbon | Gemini 3.8 Flash | Gemini 3.5 Flash-Lite | Carbon is the most expensive in the Gemini 4 family; Flash and Flash-Lite are named by Google as the lighter lines. Only the first 100,000 characters of the pricing page were read. |
| Mistral | Large 4 | 5 Flash | 5 Nano | By name and price. Mistral does not label tiers. |
| DeepSeek | V4 Pro | none | V4.1 Flash | Only two models are listed, so there is no mid tier. |
| Groq | none | GPT-OSS 120B | GPT-OSS 20B | Groq's Llama models show "Contact sales", so no flagship or Llama mid could be verified. |
| Together AI | Kimi K3 | GLM-5.3 | Qwen3.5 9B | Placed by price. Together does not label tiers, and its page does not state which models are open-weight. |

The brief wants flagship, mid and small for every provider. DeepSeek has no mid and Groq has no flagship; Together covers all three open-weight tiers instead.

## Minimum tier per task type
A line may only move to a model at or above its floor, and never above its current tier (a floor can lower but not raise the bar). "Must stay frontier" means: never below the current model's tier.

| Task type | "Good enough" floor | "Cheapest that works" floor | Reason (judgment) |
|---|---|---|---|
| Chat | mid | small | Tone and instruction following degrade first in small models. |
| Classification / extraction | small | small | Narrow, well-specified tasks; small models are commonly adequate. |
| Summarisation | small | small | Same, but test long inputs. |
| Code generation | mid | mid | Wrong code is costly, so we do not suggest small models for it. |
| RAG / Q&A | mid | small | Faithfulness to retrieved context matters; cheapest allows small. |
| Agentic / multi-step | mid | mid | Errors compound across steps. |

## Where judgment was used
- Tier labels (above) and the floors table.
- Routing shares per task (`src/lib/engine/assumptions.ts`): chat 40%, classification 50%, summarisation 30%, RAG 30%, code 20%, agentic 20%. These are assumptions, shown to the user, not measurements.
- A switch is only recommended when it saves at least 10% against the current model with the same levers; otherwise we say stay.
- Tokenizers differ between providers. We use the user's token counts unchanged for every model, and say so.
