import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/pricing/registry";
import { intakeToFormLines } from "./to-form";
import { matchModel } from "./model-match";
import type { IntakeOutput } from "./schema";

const tierOf = (id: string | null) => MODELS.find((m) => m.id === id)?.tier;
const providerOf = (id: string | null) => MODELS.find((m) => m.id === id)?.provider;

describe("model name matching", () => {
  it("accepts an exact listed model, by name or id tail, without marking it inferred", () => {
    expect(matchModel("GPT-6.2 Sol")).toEqual({ modelId: "openai/gpt-6.2-sol", inferred: false });
    expect(matchModel("we use gpt-oss-20b on Groq")).toEqual({ modelId: "groq/gpt-oss-20b", inferred: false });
  });

  it("maps older or unlisted names to the same provider and class, always inferred", () => {
    for (const name of ["GPT-5", "GPT-4", "GPT-4-class models", "o1"]) {
      const m = matchModel(name);
      expect(providerOf(m.modelId), name).toBe("openai");
      expect(tierOf(m.modelId), name).toBe("flagship");
      expect(m.inferred, name).toBe(true);
    }
    expect(tierOf(matchModel("gpt-4o-mini").modelId)).toBe("small");
    expect(tierOf(matchModel("gpt-4o").modelId)).toBe("mid");
    expect(matchModel("Claude 3 Opus")).toEqual({ modelId: "anthropic/opus-5.6", inferred: true });
    expect(tierOf(matchModel("Gemini 1.5 Pro").modelId)).toBe("flagship");
    expect(providerOf(matchModel("Gemini 1.5 Flash").modelId)).toBe("google");
  });

  it("leaves the choice to the visitor when nothing is named or the provider is unknown", () => {
    expect(matchModel(null)).toEqual({ modelId: null, inferred: true });
    expect(matchModel("our in-house Falcon")).toEqual({ modelId: null, inferred: true });
  });

  it("ignores the LLM's own model pick, so GPT-5 can never become a small model", () => {
    const out: IntakeOutput = {
      lines: [
        {
          namedModel: "GPT-5",
          modelId: "openai/gpt-6-luna", // what a model once wrongly returned: the small tier
          requestsPerMonth: 40000,
          avgInputTokens: 3000,
          avgOutputTokens: 400,
          taskType: "chat",
          quality: "good_enough",
          repeatedPrefixPct: 0,
          batchablePct: 0,
          inferred: [],
        },
      ],
    };
    const [line] = intakeToFormLines(out);
    expect(tierOf(line.modelId)).toBe("flagship");
    expect(providerOf(line.modelId)).toBe("openai");
    expect(line.inferred).toContain("modelId");
  });
});
