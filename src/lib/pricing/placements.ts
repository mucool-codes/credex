import type { TaskType } from "@/lib/engine/schema";
import type { Tier } from "./types";

/**
 * A sourced statement: "for these tasks, this model sits at this tier".
 * A model with no placement for a task is NEVER recommended for that task.
 * Sources are provider documentation; they place models within one provider's range
 * and do not prove two vendors' models are equal. See MODEL_TIERS.md.
 */
export interface Placement {
  modelId: string;
  tasks: TaskType[];
  tier: Tier;
  /** URL of the page the placement rests on. */
  source: string;
  /** What the source says (short), and what we inferred from it. */
  basis: string;
}

const ALL: TaskType[] = ["chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic"];

const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/models/overview";
const OPENAI = "https://developers.openai.com/api/docs/models";
const GEMINI_CARBON = "https://deepmind.google/models/model-cards/gemini-4-carbon/";
const GEMINI_MODELS = "https://ai.google.dev/gemini-api/docs/models";
const MISTRAL = "https://docs.mistral.ai/models/overview";
const GROQ_120B = "https://console.groq.com/docs/model/openai/gpt-oss-120b";

export const PLACEMENTS: Placement[] = [
  { modelId: "anthropic/fable-5.2", tasks: ALL, tier: "flagship", source: ANTHROPIC, basis: 'Anthropic: "For demanding reasoning and long-horizon agentic work". Inferred: the family\'s top model is flagship for every task.' },
  { modelId: "anthropic/opus-5.6", tasks: ["code_generation", "agentic", "rag_qa", "summarisation"], tier: "flagship", source: ANTHROPIC, basis: 'Anthropic: "For long-running agentic coding and knowledge work". Inferred: knowledge work covers RAG Q&A and summarisation. Not placed for chat or classification.' },
  { modelId: "anthropic/sonnet-5.6", tasks: ALL, tier: "mid", source: ANTHROPIC, basis: 'Anthropic: "The best combination of speed and intelligence". Inferred: general-purpose mid tier.' },
  { modelId: "anthropic/haiku-5.5", tasks: ["classification_extraction"], tier: "small", source: ANTHROPIC, basis: 'Anthropic: "For high-volume, latency-sensitive tasks such as classification, extraction, and routing". Not placed for other tasks.' },

  { modelId: "openai/gpt-6.3-astra", tasks: ALL, tier: "flagship", source: OPENAI, basis: 'OpenAI: "Our flagship model for your hardest projects", for complex reasoning and coding. Inferred: flagship for every task.' },
  { modelId: "openai/gpt-6.2-sol", tasks: ALL, tier: "mid", source: OPENAI, basis: 'OpenAI: "Our go-to model for everyday work, from coding to powering agents at scale"; balances intelligence and cost.' },
  { modelId: "openai/gpt-6.1-terra", tasks: ["chat", "summarisation", "agentic"], tier: "mid", source: OPENAI, basis: 'OpenAI: "A fast, efficient model for visual reasoning, precise computer use, and clear, natural writing". Inferred: writing covers chat and summarisation; computer use covers agentic.' },
  { modelId: "openai/gpt-6-luna", tasks: ["classification_extraction"], tier: "small", source: OPENAI, basis: 'OpenAI: "Our most efficient model for focused, high-volume tasks". Inferred (page does not name classification): focused high-volume work fits classification and extraction.' },

  { modelId: "google/gemini-4-carbon", tasks: ["code_generation", "agentic", "rag_qa"], tier: "flagship", source: GEMINI_CARBON, basis: 'Google model card: built for "tasks that test the limits of a model\'s intelligence", multi-step coding, high-precision knowledge work, multi-agent engineering.' },
  { modelId: "google/gemini-3.8-flash", tasks: ["code_generation", "agentic", "rag_qa"], tier: "mid", source: GEMINI_MODELS, basis: "Google: its most intelligent Flash model, for long-horizon software engineering, autonomous agents and enterprise workflows. Page is a stored copy dated 2026-11-02." },
  { modelId: "google/gemini-3.5-flash-lite", tasks: ["classification_extraction"], tier: "small", source: GEMINI_MODELS, basis: "Google: the fastest and most cost-effective 3.5 model, for high-throughput execution. Inferred (page does not name classification). Stored copy dated 2026-11-02." },

  { modelId: "mistral/large-4", tasks: ["code_generation", "agentic"], tier: "flagship", source: MISTRAL, basis: 'Mistral: "Our most capable model for agentic coding and cybersecurity".' },
  { modelId: "mistral/5-flash", tasks: ["code_generation", "agentic"], tier: "mid", source: MISTRAL, basis: 'Mistral: balances "frontier intelligence, speed, and cost for agentic and coding workloads".' },
  { modelId: "mistral/5-nano", tasks: ["agentic"], tier: "small", source: MISTRAL, basis: 'Mistral: "built for high-volume, latency- and cost-sensitive reasoning and agentic tasks".' },

  { modelId: "groq/gpt-oss-120b", tasks: ["chat", "code_generation", "agentic"], tier: "mid", source: GROQ_120B, basis: 'Groq: "ideal for advanced research, autonomous tools, and agentic applications"; lists coding, agentic and multilingual assistant uses; SWE-Bench Verified 62.4%. No comparison with other vendors is given.' },
  // No placements (so never recommended): groq/gpt-oss-20b, deepseek/*, together/*. No documentation of intended use was found.
];

/** The sourced tier for a model on a task, or null when no source supports a placement. */
export function placementTier(modelId: string, task: TaskType, placements: Placement[] = PLACEMENTS): Tier | null {
  return placements.find((p) => p.modelId === modelId && p.tasks.includes(task))?.tier ?? null;
}
