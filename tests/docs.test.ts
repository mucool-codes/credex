import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "..");

function testFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return testFiles(full);
    return /\.test\.tsx?$/.test(name) && name !== "docs.test.ts" ? [full] : [];
  });
}

/** Every `it("...")` title, found by reading the test sources. */
function titles(file: string): string[] {
  const src = readFileSync(file, "utf8");
  return [...src.matchAll(/^\s*it\(\s*(["'`])((?:\\.|(?!\1).)*)\1/gm)].map((m) => m[2].replace(/\\(["'`])/g, "$1"));
}

describe("TESTS.md", () => {
  const doc = readFileSync(path.join(ROOT, "TESTS.md"), "utf8");
  const files = [...testFiles(path.join(ROOT, "src")), ...testFiles(path.join(ROOT, "tests"))];

  it("lists every automated test by its exact title", () => {
    const missing = files.flatMap((f) =>
      titles(f)
        .filter((t) => !doc.includes(t))
        .map((t) => `${path.relative(ROOT, f)}: ${t}`),
    );
    expect(missing).toEqual([]);
  });

  it("names every test file", () => {
    const missing = files.map((f) => path.relative(ROOT, f).split(path.sep).join("/")).filter((f) => !doc.includes(f));
    expect(missing).toEqual([]);
  });
});
