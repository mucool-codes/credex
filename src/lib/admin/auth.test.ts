import { describe, expect, it } from "vitest";
import { adminSecret, passwordMatches, sessionToken, sessionValid } from "./auth";

const SECRET = "a-long-enough-secret-value";

describe("admin dashboard auth", () => {
  it("is denied by default: no secret, an empty secret or a short secret all disable it", () => {
    expect(adminSecret({})).toBeNull();
    expect(adminSecret({ ADMIN_DASHBOARD_SECRET: "   " })).toBeNull();
    expect(adminSecret({ ADMIN_DASHBOARD_SECRET: "short" })).toBeNull();
    expect(adminSecret({ ADMIN_DASHBOARD_SECRET: SECRET })).toBe(SECRET);
  });

  it("never accepts a password or cookie when no secret is configured", () => {
    expect(passwordMatches("", null)).toBe(false);
    expect(passwordMatches("anything", null)).toBe(false);
    expect(sessionValid(undefined, null)).toBe(false);
    expect(sessionValid("", null)).toBe(false);
  });

  it("accepts only the exact password and only a cookie derived from the secret", () => {
    expect(passwordMatches(SECRET, SECRET)).toBe(true);
    expect(passwordMatches(SECRET + "x", SECRET)).toBe(false);
    expect(passwordMatches(undefined, SECRET)).toBe(false);
    expect(sessionValid(sessionToken(SECRET), SECRET)).toBe(true);
    expect(sessionValid(sessionToken("another-secret-value-1"), SECRET)).toBe(false);
    expect(sessionValid(SECRET, SECRET)).toBe(false);
    expect(sessionToken(SECRET)).not.toContain(SECRET);
  });
});
