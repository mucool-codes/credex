# PRICING_SOURCES.md

Every price in `src/lib/pricing/registry.ts` (pricing version `2026-12-24.1`). All prices are USD per 1M tokens, standard list price, short-context band. All checked 2026-12-24 from the official page named on each line. The prices are read by the engine as data; the engine contains no prices.

## Anthropic
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Claude Opus 5.6: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Claude Sonnet 5.6: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Claude Haiku 5.5 (prompts up to 100K tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Prompt caching (5-minute write / read): Fable 5.2 write $10 / read $0.20; Opus 5.6 write $5 / read $0.20; Sonnet 5.6 write $2.50 / read $0.10; Haiku 5.5 write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24
- Batch: 50% off input and output for every model — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-24

## OpenAI
- GPT-6.3 Astra: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-24
- GPT-6.2 Sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-24
- GPT-6.1 Terra: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-24
- GPT-6 Luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-24
- Cached input (no write fee): Astra $0.40, Sol $0.10, Terra $0.05, Luna $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-24
- Batch: 50% off (Astra $4/$20, Sol $1/$5, Terra $0.50/$2.50, Luna $0.05/$0.25) — https://developers.openai.com/api/docs/pricing — checked 2026-12-24
- Not modelled: the long-context rate (above 272K input tokens), which is higher.

## Google (Gemini)
- Gemini 4 Carbon: input $4 / output $20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- Gemini 3.8 Flash: input $0.75 / output $3.75 per 1M tokens (through 31 Dec 2026; the page lists $1.50 / $7.50 from 1 Jan 2027) — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- Context caching read: Carbon $0.20, 3.8 Flash $0.075, 3.5 Flash-Lite $0.03 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- Batch: 50% off — https://aistudio.google.com/docs/pricing — checked 2026-12-24
- Not modelled: explicit-cache storage fees (per hour), and the Gemini 4 cache-write fee of 1.25x input that starts 12 Jan 2027. Only the first 100,000 characters of that long page were read; the Gemini 4 family names and tiers are as listed there.

## Mistral
- Mistral Large 4: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-24
- Mistral 5 Flash: input $0.21 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-24
- Mistral 5 Nano: input $0.105 / output $0.30 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-24
- Cached input: Large 4 $0.07, 5 Flash $0.025, 5 Nano $0.0125 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-24
- Batch: 50% discount versus standard pricing — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-24
- Conflict noted: https://docs.mistral.ai/models/pricing showed older models (Large 3 at $0.50 / $1.50) with no retrieval date. We used the newer page, which was retrieved 2026-12-23.

## DeepSeek
- DeepSeek V4 Pro (peak rate): input cache miss $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-24
- DeepSeek V4.1 Flash (peak rate): input cache miss $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-24
- Cache hit: V4 Pro $0.044, V4.1 Flash $0.006 per 1M tokens (peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-24
- Peak is used because it is the conservative list price; off-peak is exactly half (01:00-04:00 and 06:00-10:00 UTC Mon-Fri are peak).
- Batch: none found on https://api-docs.deepseek.com/, so none is applied.

## Groq (hosted open-weight)
- GPT-OSS 120B: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-24
- GPT-OSS 20B: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-24
- Batch: 50% off synchronous pricing — https://console.groq.com/docs/batch — checked 2026-12-24
- Prompt caching: no price verified, none applied.
- Excluded as unverified: Llama 3.3 70B and Llama 3.1 8B, which Groq's model page lists as "Contact sales".

## Together AI (hosted open-weight)
- Kimi K3: input $3 / output $15 per 1M tokens, cached input $0.30 — https://www.together.ai/pricing — checked 2026-12-24
- GLM-5.3: input $1.26 / output $3.96 per 1M tokens, cached input $0.234 — https://www.together.ai/pricing — checked 2026-12-24
- Qwen3.5 9B: input $0.17 / output $0.25 per 1M tokens, no cached price listed — https://www.together.ai/pricing — checked 2026-12-24
- Batch: the page's batch label is ambiguous and gives no percentage, so none is applied.
- The page does not say which models are open-weight; that is our assumption from the model families.

## Known gaps (TODO(owner) to re-check before submitting)
- Only text prices were read. If a provider changes a price before submission, update the registry, bump `PRICING_VERSION`, and edit this file in the same commit.
- Prices came through a page-reading tool that answers from a stored copy, with retrieval times between 2026-12-23 and 2026-12-24. Open each URL once yourself to confirm before submitting.
