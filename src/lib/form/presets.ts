import { newLineId, type FormLine } from "./form-lines";

export interface Preset {
  key: string;
  name: string;
  blurb: string;
  /** The lines without ids, for callers that must not advance the id counter (server-rendered samples). */
  raw: Omit<FormLine, "id">[];
  build: () => FormLine[];
}

/**
 * Illustrative example workloads, not real customer data. Volumes and token sizes are
 * plausible round numbers chosen to show different levers, not measurements.
 */
export const PRESETS: Preset[] = [
  {
    key: "support",
    name: "Customer support chatbot",
    blurb: "300k chats a month on a flagship model with a long system prompt.",
    raw: [
      { modelId: "anthropic/opus-5.6", requestsPerMonth: "300000", avgInputTokens: "2500", avgOutputTokens: "300", taskType: "chat", quality: "good_enough", repeatedPrefixPct: "70", batchablePct: "0" },
      { modelId: "anthropic/opus-5.6", requestsPerMonth: "60000", avgInputTokens: "1200", avgOutputTokens: "200", taskType: "classification_extraction", quality: "cheapest", repeatedPrefixPct: "50", batchablePct: "80" },
    ],
    build() {
      return this.raw.map((l) => ({ id: newLineId(), ...l }));
    },
  },
  {
    key: "docs",
    name: "Document processing pipeline",
    blurb: "Overnight extraction and summaries, most of it can wait 24 hours.",
    raw: [
      { modelId: "openai/gpt-6.3-astra", requestsPerMonth: "120000", avgInputTokens: "6000", avgOutputTokens: "500", taskType: "classification_extraction", quality: "good_enough", repeatedPrefixPct: "20", batchablePct: "90" },
      { modelId: "openai/gpt-6.3-astra", requestsPerMonth: "40000", avgInputTokens: "9000", avgOutputTokens: "900", taskType: "summarisation", quality: "good_enough", repeatedPrefixPct: "10", batchablePct: "70" },
    ],
    build() {
      return this.raw.map((l) => ({ id: newLineId(), ...l }));
    },
  },
  {
    key: "coding",
    name: "AI coding assistant",
    blurb: "Code generation that must stay on a strong model, plus cheap autocomplete.",
    raw: [
      { modelId: "anthropic/sonnet-5.6", requestsPerMonth: "150000", avgInputTokens: "8000", avgOutputTokens: "900", taskType: "code_generation", quality: "frontier", repeatedPrefixPct: "60", batchablePct: "0" },
      { modelId: "anthropic/sonnet-5.6", requestsPerMonth: "800000", avgInputTokens: "600", avgOutputTokens: "60", taskType: "code_generation", quality: "cheapest", repeatedPrefixPct: "30", batchablePct: "0" },
    ],
    build() {
      return this.raw.map((l) => ({ id: newLineId(), ...l }));
    },
  },
];
