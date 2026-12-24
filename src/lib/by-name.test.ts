import { describe, expect, it } from "vitest";
import { calculateWorkload, type WorkloadLine } from "@/lib/engine";
import { groupByName, stripNames } from "./by-name";

const line = (id: string, o: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id,
  modelId: "openai/gpt-6.3-astra",
  requestsPerMonth: 100_000,
  avgInputTokens: 1000,
  avgOutputTokens: 200,
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0,
  batchableShare: 0,
  ...o,
});

describe("grouping results by client or workflow name", () => {
  it("groups lines that share a name, ignoring case, and totals match the headline", () => {
    const lines = [line("a", { name: "Acme" }), line("b", { name: "acme " }), line("c", { name: "Globex" }), line("d")];
    const res = calculateWorkload(lines);
    const groups = groupByName(res.lines, lines.map((l) => l.name));
    expect(groups.map((g) => [g.name, g.lineCount])).toEqual([["Acme", 2], ["Globex", 1], [null, 1]]);
    const sum = (k: "currentMonthly" | "savingsMonthly") => groups.reduce((s, g) => s + g[k], 0);
    expect(sum("currentMonthly")).toBeCloseTo(res.currentMonthly, 2);
    expect(sum("savingsMonthly")).toBeCloseTo(res.savingsMonthly, 2);
  });

  it("removes names before a report is shared, and names never change the maths", () => {
    const named = [line("a", { name: "Secret client" })];
    expect(JSON.stringify(stripNames(named))).not.toContain("Secret client");
    expect(calculateWorkload(named).lines[0].optimisedMonthly).toBe(calculateWorkload(stripNames(named)).lines[0].optimisedMonthly);
    expect(JSON.stringify(calculateWorkload(named))).not.toContain("Secret client");
  });
});
