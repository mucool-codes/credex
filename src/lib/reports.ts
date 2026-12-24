import { randomBytes } from "node:crypto";
import { cache } from "react";
import type { WorkloadResult } from "@/lib/engine";
import { selectRows, supabaseConfigured } from "@/lib/server/supabase";

export const REPORT_ID_PATTERN = /^[A-Za-z0-9_-]{6,32}$/;

/** 10 random URL-safe characters (60 bits): unguessable, so a link is the only way to see a report. */
export function newReportId(): string {
  return randomBytes(8).toString("base64url").slice(0, 10);
}

/** What a public report page may see. No email, company or any other lead field ever lives in this table. */
export interface PublicReport {
  id: string;
  result: WorkloadResult;
  createdAt: string;
}

export const getReport = cache(async (id: string): Promise<PublicReport | null> => {
  if (!REPORT_ID_PATTERN.test(id) || !supabaseConfigured()) return null;
  try {
    const rows = await selectRows<{ id: string; result: WorkloadResult; created_at: string }>(
      "reports",
      `id=eq.${encodeURIComponent(id)}&select=id,result,created_at&limit=1`,
    );
    const row = rows[0];
    return row ? { id: row.id, result: row.result, createdAt: row.created_at } : null;
  } catch {
    return null;
  }
});
