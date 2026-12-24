import { describe, expect, it } from "vitest";
import { buildReportEmail } from "@/lib/server/email";
import { leadSchema } from "./schema";

describe("lead validation", () => {
  it("accepts an email alone and trims optional fields", () => {
    const r = leadSchema.safeParse({ email: " a@b.co ", company: "  ", role: "CTO" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("a@b.co");
      expect(r.data.company).toBeUndefined();
      expect(r.data.role).toBe("CTO");
    }
  });
  it("rejects a bad email, unknown fields and over-long text", () => {
    expect(leadSchema.safeParse({ email: "nope" }).success).toBe(false);
    expect(leadSchema.safeParse({ email: "a@b.co", admin: true }).success).toBe(false);
    expect(leadSchema.safeParse({ email: "a@b.co", company: "x".repeat(101) }).success).toBe(false);
    expect(leadSchema.safeParse({ email: "a@b.co", spendBand: "a lot" }).success).toBe(false);
    expect(leadSchema.safeParse({ email: "a@b.co", reportId: "../etc" }).success).toBe(false);
  });
});

describe("report email", () => {
  it("links to the report and escapes the URL in HTML", () => {
    const m = buildReportEmail({ reportUrl: 'https://x.test/r/abc123"><script>' });
    expect(m.html).not.toContain("<script>");
    expect(m.text).toContain("https://x.test/r/abc123");
  });
});
