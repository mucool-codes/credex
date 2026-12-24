import { describe, expect, it } from "vitest";
import { blankLine, loadSaved, parseFormLines } from "./form-lines";
import { PRESETS } from "./presets";

describe("form lines", () => {
  it("converts every preset into valid engine input", () => {
    for (const p of PRESETS) {
      const r = parseFormLines(p.build());
      expect(r.ok, p.name).toBe(true);
    }
  });

  it("converts percent fields to shares", () => {
    const r = parseFormLines(PRESETS[0].build());
    if (!r.ok) throw new Error("expected ok");
    expect(r.lines[0].repeatedPrefixShare).toBeCloseTo(0.7);
  });

  it("reports empty and out-of-range fields per line", () => {
    const l = { ...blankLine(), requestsPerMonth: "", repeatedPrefixPct: "150", avgInputTokens: "10", avgOutputTokens: "10" };
    const r = parseFormLines([l]);
    if (r.ok) throw new Error("expected failure");
    expect(r.errors[l.id].requestsPerMonth).toBeTruthy();
    expect(r.errors[l.id].repeatedPrefixPct).toBeTruthy();
  });

  it("restores saved state and rejects corrupt or unknown-model data", () => {
    const lines = PRESETS[1].build();
    expect(loadSaved(JSON.stringify(lines))).toHaveLength(lines.length);
    expect(loadSaved("not json")).toBeNull();
    expect(loadSaved(null)).toBeNull();
    expect(loadSaved(JSON.stringify([{ ...lines[0], modelId: "nope/x" }]))).toBeNull();
  });
});
