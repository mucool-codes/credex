import { describe, expect, it } from "vitest";
import { importUsageCsv, matchModelId, parseCsv } from "./usage-csv";
import { parseFormLines } from "@/lib/form/form-lines";

describe("usage CSV import", () => {
  it("parses quoted fields, escaped quotes and CRLF", () => {
    expect(parseCsv('a,b\r\n"x,1","he said ""hi"""\r\n')).toEqual([["a", "b"], ["x,1", 'he said "hi"']]);
  });

  it("matches dated and prefixed model names to registry ids, and rejects unknown ones", () => {
    expect(matchModelId("gpt-6.2-sol-2026-10-01")).toBe("openai/gpt-6.2-sol");
    expect(matchModelId("claude-sonnet-5-6-20261001")).toBe("anthropic/sonnet-5.6");
    expect(matchModelId("something-else")).toBeNull();
  });

  it("aggregates rows per model, scales to 30 days and derives averages and cache share", () => {
    const csv = [
      "date,model,num_model_requests,input_tokens,input_cached_tokens,output_tokens",
      "2026-11-01,gpt-6.2-sol,100,60000,40000,20000",
      "2026-11-15,gpt-6.2-sol,100,60000,40000,20000",
    ].join("\n");
    const r = importUsageCsv(csv);
    expect(r.ok).toBe(true);
    expect(r.lines).toHaveLength(1);
    const l = r.lines[0];
    expect(l.modelId).toBe("openai/gpt-6.2-sol");
    expect(l.requestsPerMonth).toBe(String(Math.round(200 * (30 / 15))));
    expect(l.avgInputTokens).toBe("1000");
    expect(l.avgOutputTokens).toBe("200");
    expect(l.repeatedPrefixPct).toBe("40");
    expect(l.inferred).toEqual(expect.arrayContaining(["taskType", "quality"]));
    expect(parseFormLines(r.lines).ok).toBe(true);
  });

  it("marks unknown models as inferred and leaves volumes blank when there is no request count", () => {
    const r = importUsageCsv("model,uncached_input_tokens,cache_read_input_tokens,output_tokens\nmystery-9,1000,0,500\n");
    expect(r.ok).toBe(true);
    expect(r.lines[0].inferred).toContain("modelId");
    expect(r.lines[0].requestsPerMonth).toBe("");
    expect(r.notes.join(" ")).toMatch(/no request count/);
  });

  it("rejects files without a model or token column, and oversize files, with a message", () => {
    expect(importUsageCsv("foo,bar\n1,2").ok).toBe(false);
    expect(importUsageCsv("model,foo\nx,1").error).toMatch(/token columns/);
    expect(importUsageCsv("model,input_tokens\n" + "x".repeat(2_100_000)).error).toMatch(/2 MB/);
  });
});
