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
  const pct = r && r.currentMonthly > 0 ? Math.round((r.savingsMonthly / r.currentMonthly) * 100) : 0;
  const keep = r && r.currentMonthly > 0 ? Math.max((r.optimisedMonthly / r.currentMonthly) * 100, 2) : 100;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #141a33 0%, #1b2766 100%)",
          color: "white",
          padding: 72,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 38, fontWeight: 700 }}>
            <div style={{ display: "flex", width: 52, height: 52, borderRadius: 14, background: "#2541b2", marginRight: 16, alignItems: "center", justifyContent: "center" }}>
              <div style={{ display: "flex", width: 26, height: 5, borderRadius: 3, background: "white" }} />
            </div>
            {PRODUCT_NAME}
          </div>
          {pct > 0 && (
            <div style={{ display: "flex", background: "#9fe8b4", color: "#0b3d1d", fontSize: 30, fontWeight: 700, padding: "10px 26px", borderRadius: 999 }}>{pct}% less than today</div>
          )}
        </div>
        {r ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 38, color: "#b9c6ff" }}>Possible LLM savings</div>
            <div style={{ display: "flex", fontSize: 168, fontWeight: 800, lineHeight: 1.05, letterSpacing: -6 }}>{formatUsd(r.savingsAnnual)}</div>
            <div style={{ display: "flex", fontSize: 36, color: "#c9d1ee", marginTop: 4 }}>
              a year · {formatUsd(r.currentMonthly)} to {formatUsd(r.optimisedMonthly)} a month
            </div>
            <div style={{ display: "flex", marginTop: 28, width: "100%", height: 16, borderRadius: 8, background: "rgba(255,255,255,0.15)" }}>
              <div style={{ display: "flex", width: `${keep}%`, height: 16, borderRadius: 8, background: "#9fe8b4" }} />
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, letterSpacing: -2 }}>Find out how much of your LLM bill is avoidable</div>
        )}
        <div style={{ display: "flex", fontSize: 28, color: "#b9c6ff" }}>Free tool by {PARENT_NAME}</div>
      </div>
    ),
    size,
  );
}
