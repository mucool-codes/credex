import type { WorkloadLine } from "./schema";
import type { WorkloadResult } from "./types";
export interface EngineOptions { cacheHitRate?: number }
export function calculateWorkload(_lines: WorkloadLine[], _options?: EngineOptions): WorkloadResult {
  throw new Error("not implemented yet");
}
export function calculateScenarios(_lines: WorkloadLine[]): never {
  throw new Error("not implemented yet");
}
