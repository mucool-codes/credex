import { describe, expect, it } from "vitest";
import { getReport, newReportId, REPORT_ID_PATTERN } from "./reports";

describe("report ids", () => {
  it("are URL-safe, 10 chars and unique", () => {
    const ids = new Set(Array.from({ length: 500 }, newReportId));
    expect(ids.size).toBe(500);
    for (const id of ids) {
      expect(id).toHaveLength(10);
      expect(REPORT_ID_PATTERN.test(id)).toBe(true);
    }
  });
  it("lookup refuses ids that could alter the database query", async () => {
    expect(await getReport("x&select=email")).toBeNull();
    expect(await getReport("../../leads")).toBeNull();
  });
});
