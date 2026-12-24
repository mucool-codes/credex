import { PLACEMENTS } from "./placements";
import type { ModelPrice, PricingRegistry, ProviderInfo } from "./types";

/**
 * Versioned pricing registry. Adding a model or changing a price means editing this
 * data only, never the engine. Every figure must also appear in PRICING_SOURCES.md
 * with its official URL and check date. Bump `version` on any change.
 */
export const PRICING_VERSION = "2026-12-24.1";

const CHECKED = "2026-12-24";

export const PROVIDERS: ProviderInfo[] = [
  { id: "anthropic", name: "Anthropic", pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing", checkedOn: CHECKED },
  { id: "openai", name: "OpenAI", pricingUrl: "https://developers.openai.com/api/docs/pricing", checkedOn: CHECKED },
  { id: "google", name: "Google (Gemini)", pricingUrl: "https://aistudio.google.com/docs/pricing", checkedOn: CHECKED },
  { id: "mistral", name: "Mistral", pricingUrl: "https://docs.mistral.ai/inference/pricing", checkedOn: CHECKED },
  { id: "deepseek", name: "DeepSeek", pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing", checkedOn: CHECKED },
  { id: "together", name: "Together AI (hosted open-weight)", pricingUrl: "https://www.together.ai/pricing", checkedOn: CHECKED },
  { id: "groq", name: "Groq (hosted open-weight)", pricingUrl: "https://console.groq.com/docs/models", checkedOn: CHECKED },
];

export const MODELS: ModelPrice[] = [
  // ---- Anthropic. Cache write = 5-minute write price. Prompts <=100K tokens for Haiku. ----
  { id: "anthropic/fable-5.2", provider: "anthropic", name: "Claude Fable 5.2", tier: "flagship", inputPer1M: 8, outputPer1M: 40, cacheReadPer1M: 0.2, cacheWritePer1M: 10, batchDiscount: 0.5 },
  { id: "anthropic/opus-5.6", provider: "anthropic", name: "Claude Opus 5.6", tier: "flagship", inputPer1M: 4, outputPer1M: 20, cacheReadPer1M: 0.2, cacheWritePer1M: 5, batchDiscount: 0.5 },
  { id: "anthropic/sonnet-5.6", provider: "anthropic", name: "Claude Sonnet 5.6", tier: "mid", inputPer1M: 2, outputPer1M: 10, cacheReadPer1M: 0.1, cacheWritePer1M: 2.5, batchDiscount: 0.5 },
  { id: "anthropic/haiku-5.5", provider: "anthropic", name: "Claude Haiku 5.5", tier: "small", inputPer1M: 0.1, outputPer1M: 0.5, cacheReadPer1M: 0.01, cacheWritePer1M: 0.125, batchDiscount: 0.5, notes: "Price shown is for prompts up to 100K tokens; above that Haiku 5.5 costs $0.50 / $2.50." },

  // ---- OpenAI. Short-context band (up to 272K input tokens). ----
  { id: "openai/gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", tier: "flagship", inputPer1M: 8, outputPer1M: 40, cacheReadPer1M: 0.4, cacheWritePer1M: null, batchDiscount: 0.5, notes: "Above 272K input tokens the price doubles." },
  { id: "openai/gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", tier: "mid", inputPer1M: 2, outputPer1M: 10, cacheReadPer1M: 0.1, cacheWritePer1M: null, batchDiscount: 0.5 },
  { id: "openai/gpt-6.1-terra", provider: "openai", name: "GPT-6.1 Terra", tier: "mid", inputPer1M: 1, outputPer1M: 5, cacheReadPer1M: 0.05, cacheWritePer1M: null, batchDiscount: 0.5 },
  { id: "openai/gpt-6-luna", provider: "openai", name: "GPT-6 Luna", tier: "small", inputPer1M: 0.1, outputPer1M: 0.5, cacheReadPer1M: 0.01, cacheWritePer1M: null, batchDiscount: 0.5 },

  // ---- Google Gemini. Explicit-cache storage fees are not modelled (see PRICING_SOURCES.md). ----
  { id: "google/gemini-4-carbon", provider: "google", name: "Gemini 4 Carbon", tier: "flagship", inputPer1M: 4, outputPer1M: 20, cacheReadPer1M: 0.2, cacheWritePer1M: null, batchDiscount: 0.5, notes: "Google says cache writes on Gemini 4 models cost 1.25x input from 12 Jan 2027." },
  { id: "google/gemini-3.8-flash", provider: "google", name: "Gemini 3.8 Flash", tier: "mid", inputPer1M: 0.75, outputPer1M: 3.75, cacheReadPer1M: 0.075, cacheWritePer1M: null, batchDiscount: 0.5, notes: "Price doubles on 1 Jan 2027 (to $1.50 / $7.50) per Google's pricing page." },
  { id: "google/gemini-3.5-flash-lite", provider: "google", name: "Gemini 3.5 Flash-Lite", tier: "small", inputPer1M: 0.3, outputPer1M: 2.5, cacheReadPer1M: 0.03, cacheWritePer1M: null, batchDiscount: 0.5 },

  // ---- Mistral. Batch 50% off per docs.mistral.ai/capabilities/batch (page gives the discount, not per-model rates). ----
  { id: "mistral/large-4", provider: "mistral", name: "Mistral Large 4", tier: "flagship", inputPer1M: 0.7, outputPer1M: 2.1, cacheReadPer1M: 0.07, cacheWritePer1M: null, batchDiscount: 0.5 },
  { id: "mistral/5-flash", provider: "mistral", name: "Mistral 5 Flash", tier: "mid", inputPer1M: 0.21, outputPer1M: 0.6, cacheReadPer1M: 0.025, cacheWritePer1M: null, batchDiscount: 0.5 },
  { id: "mistral/5-nano", provider: "mistral", name: "Mistral 5 Nano", tier: "small", inputPer1M: 0.105, outputPer1M: 0.3, cacheReadPer1M: 0.0125, cacheWritePer1M: null, batchDiscount: 0.5 },

  // ---- DeepSeek. Peak-hour rates used (off-peak is exactly half). No verified batch API. ----
  { id: "deepseek/v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", tier: "flagship", inputPer1M: 1.32, outputPer1M: 3.96, cacheReadPer1M: 0.044, cacheWritePer1M: null, batchDiscount: null, notes: "Peak rate. Off-peak (outside 01-04 and 06-10 UTC, Mon-Fri) is half." },
  { id: "deepseek/v4.1-flash", provider: "deepseek", name: "DeepSeek V4.1 Flash", tier: "small", inputPer1M: 0.3, outputPer1M: 1.2, cacheReadPer1M: 0.006, cacheWritePer1M: null, batchDiscount: null, notes: "Peak rate. Off-peak is half." },

  // ---- Hosted open-weight on Groq. Batch 50% off (console.groq.com/docs/batch). No cache price verified. ----
  { id: "groq/gpt-oss-120b", provider: "groq", name: "GPT-OSS 120B (Groq)", tier: "mid", inputPer1M: 0.33, outputPer1M: 0.71, cacheReadPer1M: null, cacheWritePer1M: null, batchDiscount: 0.5 },
  { id: "groq/gpt-oss-20b", provider: "groq", name: "GPT-OSS 20B (Groq)", tier: "small", inputPer1M: 0.17, outputPer1M: 0.36, cacheReadPer1M: null, cacheWritePer1M: null, batchDiscount: 0.5 },

  // ---- Together AI, hosted open-weight. Page does not state which are open-weight or give a batch discount; batch left out. ----
  { id: "together/kimi-k3", provider: "together", name: "Kimi K3 (Together)", tier: "flagship", inputPer1M: 3, outputPer1M: 15, cacheReadPer1M: 0.3, cacheWritePer1M: null, batchDiscount: null },
  { id: "together/glm-5.3", provider: "together", name: "GLM-5.3 (Together)", tier: "mid", inputPer1M: 1.26, outputPer1M: 3.96, cacheReadPer1M: 0.234, cacheWritePer1M: null, batchDiscount: null },
  { id: "together/qwen3.5-9b", provider: "together", name: "Qwen3.5 9B (Together)", tier: "small", inputPer1M: 0.17, outputPer1M: 0.25, cacheReadPer1M: null, cacheWritePer1M: null, batchDiscount: null },
];

export const REGISTRY: PricingRegistry = {
  version: PRICING_VERSION,
  providers: PROVIDERS,
  models: MODELS,
  placements: PLACEMENTS,
};

export function getModel(id: string, registry: PricingRegistry = REGISTRY): ModelPrice | undefined {
  return registry.models.find((m) => m.id === id);
}
