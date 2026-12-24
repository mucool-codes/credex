import { placementTier } from "@/lib/pricing/placements";
import { REGISTRY } from "@/lib/pricing/registry";
import { TIER_RANK, type ModelPrice, type PricingRegistry } from "@/lib/pricing/types";
import { ASSUMPTIONS, ROUTING_SHARE, TASK_FLOOR } from "./assumptions";
import { workloadSchema, type WorkloadLine } from "./schema";
import {
  LEVER_ORDER,
  type AuditStep,
  type LeverContribution,
  type LeverId,
  type LineResult,
  type ModelOption,
  type Verdict,
  type WorkloadResult,
} from "./types";

export interface EngineOptions {
  registry?: PricingRegistry;
  cacheHitRate?: number;
  /** Multiplies the assumed routing share (used by scenarios). */
  routingScale?: number;
  committedEnabled?: boolean;
}

export class EngineInputError extends Error {}

const M = 1_000_000;
const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
/** Round to a tenth of a cent so floating-point dust never shows as negative savings. */
const r = (n: number) => Math.round(n * 1000) / 1000;

interface Segment {
  model: ModelPrice;
  share: number;
}
interface StageFlags {
  cache: boolean;
  batch: boolean;
}
interface Cost {
  interactive: number;
  batched: number;
}

/** Monthly cost of one segment of a line. Pure arithmetic over registry prices. */
function segmentCost(seg: Segment, line: WorkloadLine, f: StageFlags, hit: number): Cost {
  const m = seg.model;
  const requests = line.requestsPerMonth * seg.share;
  const inTok = requests * line.avgInputTokens;
  const outTok = requests * line.avgOutputTokens;
  const prefixTok = inTok * line.repeatedPrefixShare;
  const freshTok = inTok - prefixTok;

  let prefixPrice = m.inputPer1M;
  if (f.cache && m.cacheReadPer1M !== null) {
    const write = m.cacheWritePer1M ?? m.inputPer1M;
    // A miss pays the write price; never worse than not caching.
    prefixPrice = Math.min(m.inputPer1M, hit * m.cacheReadPer1M + (1 - hit) * write);
  }
  const base = (freshTok * m.inputPer1M + prefixTok * prefixPrice + outTok * m.outputPer1M) / M;
  const b = line.batchableShare;
  const disc = f.batch && m.batchDiscount !== null ? m.batchDiscount : 0;
  return { interactive: base * (1 - b), batched: base * b * (1 - disc) };
}

function total(segs: Segment[], line: WorkloadLine, f: StageFlags, hit: number): Cost {
  return segs.reduce(
    (acc, s) => {
      const c = segmentCost(s, line, f, hit);
      return { interactive: acc.interactive + c.interactive, batched: acc.batched + c.batched };
    },
    { interactive: 0, batched: 0 },
  );
}
const sum = (c: Cost) => c.interactive + c.batched;

/**
 * Tier of a model for a task. Sourced placement if there is one; otherwise the model's
 * generic tier, which is only ever used to describe the model the user already runs.
 */
function rankFor(m: ModelPrice, task: WorkloadLine["taskType"], reg: PricingRegistry): number {
  return TIER_RANK[placementTier(m.id, task, reg.placements) ?? m.tier];
}
function sourcedRank(m: ModelPrice, task: WorkloadLine["taskType"], reg: PricingRegistry): number | null {
  const t = placementTier(m.id, task, reg.placements);
  return t ? TIER_RANK[t] : null;
}

function floorRank(line: WorkloadLine, current: ModelPrice, reg: PricingRegistry): number {
  const cur = rankFor(current, line.taskType, reg);
  if (line.quality === "frontier") return cur;
  return Math.min(TIER_RANK[TASK_FLOOR[line.taskType][line.quality]], cur);
}

function tradeoff(current: ModelPrice, cand: ModelPrice, line: WorkloadLine, reg: PricingRegistry): string {
  const parts: string[] = [];
  parts.push(
    cand.provider === current.provider
      ? "Same provider, so your SDK and billing stay the same."
      : "Different provider: needs a new integration and a quality check on your own prompts.",
  );
  const cr = rankFor(current, line.taskType, reg);
  const nr = rankFor(cand, line.taskType, reg);
  if (nr < cr) {
    parts.push("Lower tier for this task: test quality on your own prompts before switching.");
  } else {
    parts.push("Same quality tier, but behaviour still differs by model.");
  }
  if (cand.batchDiscount === null) parts.push("No verified batch discount.");
  return parts.join(" ");
}

export function calculateLine(
  line: WorkloadLine,
  opts: EngineOptions = {},
): LineResult {
  const registry = opts.registry ?? REGISTRY;
  const hit = opts.cacheHitRate ?? ASSUMPTIONS.cacheHitRate;
  const current = registry.models.find((m) => m.id === line.modelId);
  if (!current) throw new EngineInputError(`Unknown model "${line.modelId}"`);

  const none: StageFlags = { cache: false, batch: false };
  const cacheOn: StageFlags = { cache: true, batch: false };
  const full: StageFlags = { cache: true, batch: true };

  // Stage 0: baseline = current model at list price, no levers.
  const s0 = sum(total([{ model: current, share: 1 }], line, none, hit));

  // Candidate models for a downgrade, ranked by their own fully optimised cost.
  const minRank = floorRank(line, current, registry);
  const currentFull = sum(total([{ model: current, share: 1 }], line, full, hit));
  const candidates = registry.models
    .filter((m) => {
      if (m.id === current.id) return false;
      const rank = sourcedRank(m, line.taskType, registry); // no sourced placement = never recommended
      if (rank === null || rank < minRank) return false;
      // "Must stay frontier": vendor docs place models within one family, not across vendors,
      // so only same-provider models are accepted.
      if (line.quality === "frontier" && m.provider !== current.provider) return false;
      return true;
    })
    .map((m) => ({ m, cost: sum(total([{ model: m, share: 1 }], line, full, hit)) }))
    // A switch must also be cheaper at list price, so no lever stage can ever raise the cost.
    .filter((c) => c.cost < currentFull && sum(total([{ model: c.m, share: 1 }], line, none, hit)) <= s0)
    .sort((a, b) => a.cost - b.cost || a.m.id.localeCompare(b.m.id));
  const options: ModelOption[] = candidates.slice(0, 3).map(({ m, cost }) => ({
    modelId: m.id,
    name: m.name,
    tier: placementTier(m.id, line.taskType, registry.placements) ?? m.tier,
    monthlyCost: r(cost),
    tradeoff: tradeoff(current, m, line, registry),
  }));
  const best = candidates[0];
  const switched = !!best && best.cost <= currentFull * (1 - ASSUMPTIONS.minSwitchSaving);
  const target = switched ? best.m : current;

  // Stage 1: downgrade.
  let segs: Segment[] = [{ model: target, share: 1 }];
  const s1 = sum(total(segs, line, none, hit));

  // Stage 2: routing. Only when no downgrade happened (a downgraded line is already on the cheap model).
  let routing: LineResult["routing"] = null;
  // Never for "must stay frontier": routing sends traffic to a lower tier, which that requirement forbids.
  if (!switched && line.quality !== "frontier") {
    const curRank = rankFor(current, line.taskType, registry);
    const route = registry.models
      .filter(
        (m) => {
          const rank = sourcedRank(m, line.taskType, registry);
          return (
          rank !== null &&
          m.provider === current.provider &&
          rank >= minRank &&
          rank < curRank &&
          sum(total([{ model: m, share: 1 }], line, none, hit)) < s0
          );
        },
      )
      .sort((a, b) => a.inputPer1M + a.outputPer1M - (b.inputPer1M + b.outputPer1M))[0];
    const share = Math.min(ASSUMPTIONS.maxRoutingShare, ROUTING_SHARE[line.taskType] * (opts.routingScale ?? 1));
    if (route && share > 0) {
      segs = [
        { model: current, share: 1 - share },
        { model: route, share },
      ];
      routing = {
        modelId: route.id,
        share,
        reason: `Assumed ${Math.round(share * 100)}% of ${line.taskType.replace(/_/g, " ")} requests are simple enough for ${route.name}; the rest stay on ${current.name}.`,
      };
    }
  }
  const s2 = sum(total(segs, line, none, hit));
  const s3 = sum(total(segs, line, cacheOn, hit));
  const afterBatch = total(segs, line, full, hit);
  const s4 = sum(afterBatch);

  // Stage 5: committed capacity on interactive traffic, only for material spend.
  const committedOn = opts.committedEnabled ?? true;
  const committed =
    committedOn && s4 >= ASSUMPTIONS.committedMinMonthlySpend
      ? afterBatch.interactive * ASSUMPTIONS.committedDiscount
      : 0;
  const s5 = s4 - committed;

  const stages = [s0, s1, s2, s3, s4, s5];
  const hitPct = Math.round(hit * 100);
  const explain: Record<LeverId, string> = {
    downgrade: switched
      ? `Move from ${current.name} to ${target.name}, the cheapest model that meets "${line.quality.replace("_", " ")}" for ${line.taskType.replace(/_/g, " ")}.`
      : "No cheaper model clears your quality requirement by enough to justify migration.",
    routing: routing
      ? routing.reason
      : line.quality === "frontier"
        ? "Not applied: you require frontier quality, so no traffic is sent to a lower tier."
        : "Not applied: the line is already on a cheaper model, or no cheaper same-provider model with a documented placement for this task meets your quality requirement.",
    caching: `Cache the ${Math.round(line.repeatedPrefixShare * 100)}% repeated prefix, assuming a ${hitPct}% hit rate using ${target.name}'s real cache prices.`,
    batch: target.batchDiscount === null
      ? "Not available: no verified batch discount for this provider."
      : `Send the ${Math.round(line.batchableShare * 100)}% of requests that can wait 24h through the batch API (${Math.round(target.batchDiscount * 100)}% off).`,
    committed: committed > 0
      ? `Flat ${Math.round(ASSUMPTIONS.committedDiscount * 100)}% off list on interactive traffic, only because this line spends over ${usd(ASSUMPTIONS.committedMinMonthlySpend)}/month.`
      : `Not applied: needs over ${usd(ASSUMPTIONS.committedMinMonthlySpend)}/month on this line after other levers.`,
  };
  const levers: LeverContribution[] = LEVER_ORDER.map((lever, i) => ({
    lever,
    monthlySavings: Math.max(0, r(stages[i] - stages[i + 1])),
    explanation: explain[lever],
  }));
  const savings = levers.reduce((a, l) => a + l.monthlySavings, 0);

  const stageNames: AuditStep["lever"][] = ["baseline", ...LEVER_ORDER];
  const audit: AuditStep[] = [
    {
      lever: "baseline",
      formula: `${line.requestsPerMonth} req x (${line.avgInputTokens} in x $${current.inputPer1M}/1M + ${line.avgOutputTokens} out x $${current.outputPer1M}/1M)`,
      monthlyBefore: r(s0),
      monthlyAfter: r(s0),
    },
    ...LEVER_ORDER.map((lever, i) => ({
      lever: stageNames[i + 1],
      formula: explain[lever],
      monthlyBefore: r(stages[i]),
      monthlyAfter: r(stages[i + 1]),
    })),
  ];

  let verdict: Verdict;
  let reason: string;
  if (switched) {
    verdict = "switch";
    reason = `Switching to ${target.name} saves ${usd(r(savings))}/month; check quality on your own prompts first.`;
  } else if (savings > 0) {
    verdict = "optimise_in_place";
    reason =
      candidates.length > 0
        ? `Cheaper models save under ${Math.round(ASSUMPTIONS.minSwitchSaving * 100)}%, so stay on ${current.name} and use caching, batch or routing to save ${usd(r(savings))}/month.`
        : `No cheaper model with a documented placement for this task meets your "${line.quality.replace("_", " ")}" requirement, so keep ${current.name} and save ${usd(r(savings))}/month with caching, batch or routing.`;
  } else {
    verdict = "already_efficient";
    reason = `This line is already efficient: no cheaper acceptable model or usable lever found for ${current.name}.`;
  }

  return {
    lineId: line.id,
    currentModelId: current.id,
    recommendedModelId: target.id,
    currentMonthly: r(s0),
    optimisedMonthly: r(s0 - savings),
    savingsMonthly: r(savings),
    levers,
    routing,
    options,
    verdict,
    reason,
    audit,
  };
}

export function calculateWorkload(input: WorkloadLine[], opts: EngineOptions = {}): WorkloadResult {
  const parsed = workloadSchema.safeParse(input);
  if (!parsed.success) throw new EngineInputError(parsed.error.issues.map((i) => i.message).join("; "));
  const registry = opts.registry ?? REGISTRY;
  const lines = parsed.data.map((l) => calculateLine(l, opts));
  const leverTotals = Object.fromEntries(LEVER_ORDER.map((l) => [l, 0])) as Record<LeverId, number>;
  for (const l of lines) for (const lv of l.levers) leverTotals[lv.lever] = r(leverTotals[lv.lever] + lv.monthlySavings);
  const currentMonthly = r(lines.reduce((a, l) => a + l.currentMonthly, 0));
  const savingsMonthly = r(lines.reduce((a, l) => a + l.savingsMonthly, 0));
  return {
    pricingVersion: registry.version,
    lines,
    currentMonthly,
    optimisedMonthly: r(currentMonthly - savingsMonthly),
    savingsMonthly,
    savingsAnnual: r(savingsMonthly * 12),
    leverTotals,
    messaging: savingsMonthly < 50 ? "under_50" : savingsMonthly > 1000 ? "surface_meterline" : "standard",
    assumptions: [
      `Levers apply in this order: ${LEVER_ORDER.join(" > ")}. Each is measured on what earlier levers left, so savings never overlap.`,
      `Prompt-cache hit rate ${Math.round((opts.cacheHitRate ?? ASSUMPTIONS.cacheHitRate) * 100)}% of repeated-prefix tokens.`,
      `Committed capacity: flat ${Math.round(ASSUMPTIONS.committedDiscount * 100)}% off list on interactive traffic, only for lines over ${usd(ASSUMPTIONS.committedMinMonthlySpend)}/month.`,
      "Token counts differ between providers' tokenizers; your counts are used unchanged for every model.",
      "Prices are list prices for short-context prompts. Gemini explicit-cache storage fees and long-context surcharges are not modelled.",
    ],
  };
}

export type ScenarioName = "conservative" | "expected" | "optimistic";

/** Three outcomes under explicit assumptions. Still pure arithmetic, no LLM. */
export function calculateScenarios(lines: WorkloadLine[], registry?: PricingRegistry): Record<ScenarioName, WorkloadResult> {
  return {
    conservative: calculateWorkload(lines, { registry, cacheHitRate: 0.6, routingScale: 0.5, committedEnabled: false }),
    expected: calculateWorkload(lines, { registry }),
    optimistic: calculateWorkload(lines, { registry, cacheHitRate: 0.95, routingScale: 1.5, committedEnabled: true }),
  };
}
