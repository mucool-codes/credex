import { ImageResponse } from "next/og";
import { PRODUCT_NAME, PARENT_NAME } from "@/lib/brand";
import { formatUsd } from "@/lib/format";
import { getReport } from "@/lib/reports";

export const alt = "LLM cost savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Shows only the savings figures. Reports hold no lead data, so nothing private can appear here. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getReport(id);
  const r = report?.result;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#064e3b", color: "white", padding: 72 }}>
        <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>{PRODUCT_NAME}</div>
        {r ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 40, color: "#a7f3d0" }}>Possible LLM savings</div>
            <div style={{ display: "flex", fontSize: 150, fontWeight: 800, lineHeight: 1.1 }}>{formatUsd(r.savingsAnnual)}</div>
            <div style={{ display: "flex", fontSize: 40, color: "#a7f3d0" }}>
              a year · {formatUsd(r.currentMonthly)} to {formatUsd(r.optimisedMonthly)} a month
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", fontSize: 72, fontWeight: 800 }}>Find out how much of your LLM bill is avoidable</div>
        )}
        <div style={{ display: "flex", fontSize: 28, color: "#a7f3d0" }}>Free tool by {PARENT_NAME}</div>
      </div>
    ),
    size,
  );
}
