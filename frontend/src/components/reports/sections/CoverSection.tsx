"use client"

import { useEffect } from "react"
import Frame from "./Frame"
import type { SectionProps } from "./types"

export default function CoverSection({ ctx, onReady }: SectionProps) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { onReady() }, [])

  const date = new Date(ctx.report.rangeEnd).toLocaleDateString("fr-FR")
  const title = ctx.report.title?.trim() || `Performance Report — (${ctx.report.site || "BBP"})`

  return (
    <Frame>
      <div style={{
        flex: 1, position: "relative",
        display: "flex", flexDirection: "column",
      }}>
        {/* Centre block — logo + title + date */}
        <div style={{
          flex: 1,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          textAlign: "center",
          gap: 8,
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/ocp/ocp-logo.svg"
            alt="OCP"
            style={{ height: 80, width: "auto", marginBottom: 18 }}
          />
          <h1 style={{
            margin: 0, fontSize: 36, fontWeight: 900,
            color: "#0f172a",
            letterSpacing: "-0.03em", lineHeight: 1.15,
          }}>
            {title}
          </h1>
          <div style={{
            fontSize: 24, fontWeight: 600, color: "#0f172a",
            letterSpacing: "-0.01em",
          }}>
            Date: {date}
          </div>
        </div>

        {/* Operation engineers — anchored above the footer */}
        <div style={{ paddingBottom: 8 }}>
          <div style={{
            fontSize: 16, fontWeight: 800, color: "#0f172a",
            marginBottom: 10,
          }}>
            Operation Engineers:
          </div>
          <ShiftLine label="DAY SHIFT"   value={ctx.report.dayShiftEngineer || "—"}/>
          <ShiftLine label="NIGHT SHIFT" value={ctx.report.nightShiftEngineer || "—"}/>
        </div>
      </div>
    </Frame>
  )
}

function ShiftLine({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginBottom: 6 }}>
      <span style={{
        minWidth: 140,
        fontSize: 17, fontWeight: 800,
        color: "#0f172a",
      }}>
        {label}:
      </span>
      <span style={{ fontSize: 17, fontWeight: 500, color: "#0f172a" }}>{value}</span>
    </div>
  )
}
