import type { LineResult, WorkloadLine } from "@/lib/engine";

export interface NameGroup {
  /** The label the user typed, or null for lines left unnamed. */
  name: string | null;
  lineCount: number;
  currentMonthly: number;
  optimisedMonthly: number;
  savingsMonthly: number;
}

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Add up cost and savings per user-given name (case-insensitive, first spelling wins).
 * Totals are plain sums of the per-line results, so they always match the headline numbers.
 * Unnamed lines are grouped last.
 */
export function groupByName(lines: LineResult[], names: (string | undefined)[]): NameGroup[] {
  const groups = new Map<string, NameGroup>();
  lines.forEach((l, i) => {
    const raw = names[i]?.trim();
    const key = raw ? raw.toLowerCase() : "\u0000unnamed";
    let g = groups.get(key);
    if (!g) {
      g = { name: raw || null, lineCount: 0, currentMonthly: 0, optimisedMonthly: 0, savingsMonthly: 0 };
      groups.set(key, g);
    }
    g.lineCount += 1;
    g.currentMonthly = cents(g.currentMonthly + l.currentMonthly);
    g.optimisedMonthly = cents(g.optimisedMonthly + l.optimisedMonthly);
    g.savingsMonthly = cents(g.savingsMonthly + l.savingsMonthly);
  });
  return [...groups.values()].sort((a, b) => (a.name === null ? 1 : b.name === null ? -1 : b.currentMonthly - a.currentMonthly));
}

/** Remove private names before a workload leaves the browser for a shareable report. */
export function stripNames(lines: WorkloadLine[]): WorkloadLine[] {
  return lines.map((l) => {
    const rest = { ...l };
    delete rest.name;
    return rest;
  });
}
