import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ResultsView } from "./results-view";
import type { WorkloadResult } from "@/lib/engine";

const base: WorkloadResult = {
  pricingVersion: "test",
  lines: [
    {
      lineId: "a",
      currentModelId: "anthropic/opus-5.6",
      recommendedModelId: "anthropic/sonnet-5.6",
      currentMonthly: 2000,
      optimisedMonthly: 800,
      savingsMonthly: 1200,
      levers: [],
      routing: null,
      options: [{ modelId: "anthropic/sonnet-5.6", name: "Claude Sonnet 5.6", tier: "mid", monthlyCost: 900, tradeoff: "Slightly weaker on hard tasks." }],
      verdict: "switch",
      reason: "Sonnet is enough for this chat traffic.",
      audit: [{ lever: "baseline", formula: "tokens x price", monthlyBefore: 2000, monthlyAfter: 2000 }],
    },
  ],
  currentMonthly: 2000,
  optimisedMonthly: 800,
  savingsMonthly: 1200,
  savingsAnnual: 14400,
  leverTotals: { downgrade: 900, routing: 0, caching: 200, batch: 100, committed: 0 },
  messaging: "surface_meterline",
  assumptions: ["Cache hit rate 90%"],
};

describe("ResultsView", () => {
  it("shows headline numbers, the chart alternative text and Meterline above $1,000/month", () => {
    const html = renderToStaticMarkup(<ResultsView result={base} />);
    expect(html).toContain("$14,400");
    expect(html).toContain("Talk to Meterline");
    expect(html).toContain("Prompt caching $200");
    expect(html).toContain("How was this calculated?");
  });

  it("is honest when savings are under $50 a month", () => {
    const html = renderToStaticMarkup(<ResultsView result={{ ...base, messaging: "under_50", savingsMonthly: 20 }} />);
    expect(html).toContain("not much to save");
    expect(html).not.toContain("Talk to Meterline");
  });
});
