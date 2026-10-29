"use client"

import { useEffect, useState } from "react"
import Frame, { SectionBanner } from "./Frame"
import type { SectionProps } from "./types"

interface ApiEvent {
  id:              string
  areaName:        string
  reason:          string | null
  timeUsage:       string | null
  from:            string
  to:              string | null
  durationMinutes: number | null
}

const REASON_TO_TYPE: Record<string, string> = {
  BREAKDOWN:           "Mechanical",
  PLANNED_MAINTENANCE: "Mechanical",
  CHANGEOVER:          "Operations",
  QUALITY_ISSUE:       "Quality",
  WAITING_MATERIAL:    "Operations",
  WAITING_OPERATOR:    "Operations",
  NO_DEMAND:           "General",
  OTHER:               "General",
}

function fmtH(min: number) {
  const h = Math.floor(min / 60), m = min % 60
  return `${h}:${String(m).padStart(2, "0")}`
}

export default function TimeUsageModelSection({ ctx, onReady }: SectionProps) {
  const [events, setEvents] = useState<ApiEvent[] | null>(null)

  useEffect(() => {
    fetch("/api/events", { cache: "no-store" })
      .then(r => r.ok ? r.json() : [])
      .then((all: ApiEvent[]) => {
        const startMs = ctx.rangeStart.getTime()
        const endMs   = ctx.rangeEnd.getTime()
        setEvents(all.filter(e => {
          const t = new Date(e.from).getTime()
          return t >= startMs && t <= endMs
        }))
      })
      .catch(() => setEvents([]))
      .finally(() => onReady())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const date = new Date(ctx.report.rangeEnd).toLocaleDateString("fr-FR")
  const periodH = Math.max(0.01, (ctx.rangeEnd.getTime() - ctx.rangeStart.getTime()) / 3_600_000)

  // Aggregate downtime
  const downtimeMin = (events ?? []).reduce((s, e) => s + (e.durationMinutes ?? 0), 0)
  const downtimeH = downtimeMin / 60
  const operatingH = Math.max(0, periodH - downtimeH)

  // Split downtime by usage class
  const sumByUsage = (key: "PLANNED_DOWNTIME" | "UNPLANNED_DOWNTIME" | "IDLE") =>
    (events ?? []).filter(e => e.timeUsage === key)
      .reduce((s, e) => s + (e.durationMinutes ?? 0), 0)

  const schedMaintMin    = sumByUsage("PLANNED_DOWNTIME")
  const unschedMaintMin  = (events ?? [])
    .filter(e => e.timeUsage === "UNPLANNED_DOWNTIME" && e.reason === "BREAKDOWN")
    .reduce((s, e) => s + (e.durationMinutes ?? 0), 0)
  const opDelayMin = (events ?? [])
    .filter(e => e.timeUsage === "UNPLANNED_DOWNTIME" && e.reason !== "BREAKDOWN")
    .reduce((s, e) => s + (e.durationMinutes ?? 0), 0)
  const standbyMin = sumByUsage("IDLE")

  const byArea: Record<string, number> = {}
  const byType: Record<string, number> = {}
  ;(events ?? []).forEach(e => {
    const dur = e.durationMinutes ?? 0
    if (e.areaName) byArea[e.areaName.toUpperCase()] = (byArea[e.areaName.toUpperCase()] ?? 0) + dur
    const type = e.reason ? (REASON_TO_TYPE[e.reason] ?? "General") : "General"
    byType[type] = (byType[type] ?? 0) + dur
  })

  const areaBars = Object.entries(byArea)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
  const typeBars = Object.entries(byType)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  return (
    <Frame title={`Daily Report ${ctx.report.site || "BBP"} : ${date}`} date={date}>
      <SectionBanner>Time Usage Model (h)</SectionBanner>

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1.35fr 1fr", gap: 12, minHeight: 0 }}>
        {/* LEFT — waterfall */}
        <div style={{
          background: "#fff",
          border: "1px solid rgba(0,97,44,0.18)",
          borderRadius: 8,
          padding: "12px 14px",
          display: "flex",
        }}>
          <Waterfall
            periodH={periodH}
            operatingH={operatingH}
            opDelayH={opDelayMin / 60}
            standbyH={standbyMin / 60}
            unschedMaintH={unschedMaintMin / 60}
            schedMaintH={schedMaintMin / 60}
          />
        </div>

        {/* RIGHT — two bar lists */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0 }}>
          <BarList title="Downtime by Area (%)" items={areaBars} totalH={periodH} valueFmt={fmtH}/>
          <BarList title="Downtime by type (%)" items={typeBars} totalH={periodH} valueFmt={fmtH}/>
        </div>
      </div>
    </Frame>
  )
}

function Waterfall({
  periodH, operatingH, opDelayH, standbyH, unschedMaintH, schedMaintH,
}: {
  periodH: number; operatingH: number; opDelayH: number
  standbyH: number; unschedMaintH: number; schedMaintH: number
}) {
  // Cascading bars — top = calendar (full width); each subsequent layer drops
  // one bucket from the right edge. x0 is generous on the left so the
  // "Achieved : X,Yh / Target : Z,Wh" labels in the operating row fit fully
  // without clipping at the canvas edge.
  const W = 640, H = 360
  const rowH = 38
  const x0 = 110
  const innerW = W - x0 - 10
  const px = (h: number) => innerW * (h / Math.max(periodH, 1))

  // Left labels showing cumulative hour totals
  const calH       = periodH
  const schedAvH   = calH - schedMaintH
  const availH     = schedAvH - unschedMaintH
  const utilisedH  = availH - standbyH

  const segments = [
    { y: 8,                 label: "Calendar Time",       w: px(calH),       fill: "#5b8bb7", textColor: "#fff" },
    { y: 8 +     rowH + 4,  label: "Scheduled Available Time", w: px(schedAvH), fill: "#9bc1d8", textColor: "#1b1c1c" },
    { y: 8 + 2 * (rowH + 4),label: "Available Time",      w: px(availH),     fill: "#d2b6d8", textColor: "#1b1c1c" },
    { y: 8 + 3 * (rowH + 4),label: "Utilised Time",       w: px(utilisedH),  fill: "#f3cfa8", textColor: "#1b1c1c" },
    { y: 8 + 4 * (rowH + 4),label: "Operating Time",      w: px(operatingH), fill: "#a3d39c", textColor: "#1b1c1c" },
  ]

  // Side blocks for the dropped portions
  const sideBlocks = [
    { x0Px: px(schedAvH),  wPx: px(schedMaintH),   label: "Scheduled\nMaintenance",   fill: "#cfe6f4", row: 1 },
    { x0Px: px(availH),    wPx: px(unschedMaintH), label: "Unscheduled\nMaintenance", fill: "#e3c9e8", row: 2 },
    { x0Px: px(utilisedH), wPx: px(standbyH),      label: "Operational\nStandby",     fill: "#fbe1c5", row: 3 },
    { x0Px: px(operatingH),wPx: px(opDelayH),      label: "Operational\ndelay",       fill: "#ceeac6", row: 4 },
  ]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      {/* Hour labels left — one per cascade row */}
      {[calH, schedAvH, availH, utilisedH].map((v, i) => (
        <text key={i} x={x0 - 8} y={8 + i * (rowH + 4) + rowH / 2 + 4}
          fontSize={11} fontWeight={700} fill="#1b1c1c" textAnchor="end">
          {Math.round(v)}
        </text>
      ))}
      {/* Operating row label — "Achieved : Xh / Target : Yh" stacked */}
      <text x={x0 - 8} y={8 + 4 * (rowH + 4) + rowH / 2 - 2}
        fontSize={9.5} fontWeight={700} fill="#1b1c1c" textAnchor="end">
        Achieved :{operatingH.toFixed(1).replace(".", ",")}h
      </text>
      <text x={x0 - 8} y={8 + 4 * (rowH + 4) + rowH / 2 + 10}
        fontSize={9.5} fontWeight={700} fill="#1b1c1c" textAnchor="end">
        Target : {periodH.toFixed(1).replace(".", ",")}h
      </text>

      {/* Main cascading bars */}
      {segments.map((s, i) => (
        <g key={s.label}>
          <rect x={x0} y={s.y} width={s.w} height={rowH} fill={s.fill}
            stroke="rgba(0,0,0,0.10)" strokeWidth={0.5}/>
          <text x={x0 + s.w / 2} y={s.y + rowH / 2 + 4}
            fontSize={i === 4 ? 12 : 11} fontWeight={800} fill={s.textColor} textAnchor="middle">
            {s.label}
          </text>
        </g>
      ))}

      {/* Side blocks — drop pillars */}
      {sideBlocks.map((b, i) => {
        if (b.wPx <= 1) return null
        const y = 8 + b.row * (rowH + 4)
        const pillarTop = y
        const pillarH = b.row === 4 ? rowH : (5 - b.row) * (rowH + 4) - 4
        const cx = x0 + b.x0Px + b.wPx / 2
        const cy = pillarTop + pillarH / 2
        // Rotate the label when the pillar is taller than it is wide (i.e. when
        // it's a vertical strip). writingMode="tb" doesn't render reliably in
        // headless Chrome — a CSS/SVG rotation transform is dependable.
        const vertical = pillarH > 60 && b.wPx < 70
        return (
          <g key={i}>
            <rect x={x0 + b.x0Px} y={pillarTop} width={b.wPx} height={pillarH} fill={b.fill}
              stroke="rgba(0,0,0,0.10)" strokeWidth={0.5}/>
            <g transform={vertical ? `rotate(-90 ${cx} ${cy})` : undefined}>
              {b.label.split("\n").map((line, li) => (
                <text key={li}
                  x={cx}
                  y={cy + (li - (b.label.split("\n").length - 1) / 2) * 11}
                  fontSize={9} fontWeight={700} fill="#1b1c1c"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >{line}</text>
              ))}
            </g>
          </g>
        )
      })}

      {/* Bottom hour scale numbers — one per bucket, just below the last cascade */}
      <g transform={`translate(0, ${8 + 5 * (rowH + 4) + 2})`}>
        {[
          { x: x0 + px(operatingH) / 2,                v: operatingH },
          { x: x0 + px(operatingH) + px(opDelayH) / 2, v: opDelayH },
          { x: x0 + px(utilisedH) + px(standbyH) / 2,  v: standbyH },
          { x: x0 + px(availH) + px(unschedMaintH) / 2,v: unschedMaintH },
          { x: x0 + px(schedAvH) + px(schedMaintH) / 2,v: schedMaintH },
        ].map((v, i) => (
          v.v > 0 ? (
            <text key={i} x={v.x} y={10} fontSize={10} fontWeight={800} fill="#1b1c1c" textAnchor="middle">
              {v.v.toFixed(1).replace(".", ",")}
            </text>
          ) : null
        ))}
      </g>
    </svg>
  )
}

function BarList({
  title, items, totalH, valueFmt,
}: {
  title: string
  items: [string, number][]
  totalH: number
  valueFmt: (min: number) => string
}) {
  const totalMin = totalH * 60
  const maxVal = Math.max(1, ...items.map(([, v]) => v))

  return (
    <div style={{
      background: "#fff",
      border: "1px solid rgba(0,97,44,0.18)",
      borderRadius: 8,
      padding: "10px 14px",
      flex: 1, minHeight: 0,
      display: "flex", flexDirection: "column",
    }}>
      <div style={{
        textAlign: "center", marginBottom: 8,
        fontSize: 12, fontWeight: 800, color: "#0d2e6e",
      }}>{title}</div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
        {items.length === 0 && (
          <div style={{ textAlign: "center", color: "#6f7a6e", fontSize: 11 }}>No downtime in this period.</div>
        )}
        {items.map(([label, value]) => {
          const w = (value / maxVal) * 64
          return (
            <div key={label} style={{
              display: "grid", gridTemplateColumns: "120px 1fr 38px",
              alignItems: "center", gap: 6, fontSize: 10,
            }}>
              <div style={{ textAlign: "right", fontWeight: 700, color: "#1b1c1c" }}>{label}</div>
              <div style={{ position: "relative", height: 12 }}>
                <div style={{
                  height: 12, width: `${w}%`,
                  background: "#326792",
                  borderRadius: 0,
                }}/>
              </div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#1b1c1c" }}>{valueFmt(value)}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
