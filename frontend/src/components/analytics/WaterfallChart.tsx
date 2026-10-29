"use client"

import { useMemo, useState } from "react"
import type { TimeUsageTreeNode } from "@/lib/hooks/useAnalyticsExtras"
import { TIME_USAGE } from "./palette"

interface Props {
  tree: TimeUsageTreeNode
  height?: number
}

interface Step {
  id: string
  label: string
  kind: "total" | "loss"
  value: number
  from: number
  to: number
  color: string
}

function findNode(root: TimeUsageTreeNode, id: string): TimeUsageTreeNode | null {
  if (root.id === id) return root
  for (const c of root.children) {
    const m = findNode(c, id)
    if (m) return m
  }
  return null
}

// OCP palette — running-level totals in deep grey, operating in primary green,
// losses graded mint → red → amber → neutral. See palette.ts.
const TOTAL_COLOR  = TIME_USAGE.level
const FINAL_COLOR  = TIME_USAGE.operating
const LOSS_COLOR: Record<string, string> = {
  "scheduled-maintenance":   TIME_USAGE.scheduledMaintenance,
  "unscheduled-maintenance": TIME_USAGE.unscheduledMaintenance,
  "operational-delays":      TIME_USAGE.operationalDelays,
  "standby":                 TIME_USAGE.standby,
}

// viewBox tuned for a half-width card: 580 × ~320 keeps a roughly 16:9 aspect
// so the chart still has vertical room when rendered next to Allocation.
const W     = 580
const PAD_L = 46
const PAD_R = 46
const PAD_T = 28
const PAD_B = 70

export default function WaterfallChart({ tree, height = 320 }: Props) {
  const [hovered, setHovered] = useState<string | null>(null)

  const steps = useMemo<Step[]>(() => {
    const get = (id: string) => findNode(tree, id)?.hours ?? 0
    const calendar  = get("calendar")
    const schedAv   = get("scheduled-available")
    const schedMaint= calendar - schedAv
    const avail     = get("available")
    const unschedM  = schedAv - avail
    const utilised  = get("utilised")
    const opDelays  = avail - utilised
    const operating = get("operating")
    const standby   = utilised - operating

    return [
      { id: "calendar",                label: "Calendar",         kind: "total", value: calendar,  from: 0,         to: calendar,  color: TOTAL_COLOR },
      { id: "scheduled-maintenance",   label: "Sched. Maint",     kind: "loss",  value: schedMaint,from: schedAv,   to: calendar,  color: LOSS_COLOR["scheduled-maintenance"] },
      { id: "scheduled-available",     label: "Sched. Available", kind: "total", value: schedAv,   from: 0,         to: schedAv,   color: TOTAL_COLOR },
      { id: "unscheduled-maintenance", label: "Unsched. Maint",   kind: "loss",  value: unschedM,  from: avail,     to: schedAv,   color: LOSS_COLOR["unscheduled-maintenance"] },
      { id: "available",               label: "Available",        kind: "total", value: avail,     from: 0,         to: avail,     color: TOTAL_COLOR },
      { id: "operational-delays",      label: "Op. Delays",       kind: "loss",  value: opDelays,  from: utilised,  to: avail,     color: LOSS_COLOR["operational-delays"] },
      { id: "utilised",                label: "Utilised",         kind: "total", value: utilised,  from: 0,         to: utilised,  color: TOTAL_COLOR },
      { id: "standby",                 label: "Standby",          kind: "loss",  value: standby,   from: operating, to: utilised,  color: LOSS_COLOR.standby },
      { id: "operating",               label: "Operating",        kind: "total", value: operating, from: 0,         to: operating, color: FINAL_COLOR },
    ]
  }, [tree])

  const calendarHours = steps[0]?.value ?? 0
  const max   = Math.max(1, ...steps.map(s => s.to))
  const inner = { x: PAD_L, y: PAD_T, w: W - PAD_L - PAD_R, h: height - PAD_T - PAD_B }
  const slot  = inner.w / steps.length
  const barW  = slot * 0.62
  const yScale = (v: number) => inner.y + (1 - v / max) * inner.h

  const empty = steps.every(s => s.value <= 0.0001)

  return (
    <Card>
      <Header />
      {empty ? (
        <div style={{ padding: 48, textAlign: "center", color: "#6f7a6e", fontSize: 13 }}>
          No completed events in the selected window — waterfall unavailable.
        </div>
      ) : (
        <div style={{ padding: "16px 24px 24px" }}>
          <svg viewBox={`0 0 ${W} ${height}`} style={{ width: "100%", height: "auto", display: "block" }}>
            {/* Y axes — left: hours, right: % of calendar */}
            {[0, 0.25, 0.5, 0.75, 1].map(t => {
              const y = inner.y + (1 - t) * inner.h
              return (
                <g key={t}>
                  <line x1={inner.x} x2={inner.x + inner.w} y1={y} y2={y} stroke="#edeeeb" strokeWidth={1}/>
                  <text x={inner.x - 10} y={y + 3} textAnchor="end" fontSize={10} fontWeight={800} fontFamily="monospace" fill="#3f493f">
                    {(max * t).toFixed(0)}h
                  </text>
                  <text x={inner.x + inner.w + 10} y={y + 3} textAnchor="start" fontSize={10} fontWeight={800} fontFamily="monospace" fill="#3f493f">
                    {Math.round(t * 100)}%
                  </text>
                </g>
              )
            })}

            {/* Connector lines (running-level carry-over) */}
            {steps.map((s, i) => {
              if (i === 0) return null
              const prev = steps[i - 1]
              const xPrevCenter = inner.x + (i - 1) * slot + slot / 2
              const xCurrCenter = inner.x + i * slot + slot / 2
              const level = s.kind === "loss" ? s.to : prev.to
              const cy = yScale(level)
              return (
                <line
                  key={`c-${s.id}`}
                  x1={xPrevCenter + barW / 2} x2={xCurrCenter - barW / 2}
                  y1={cy} y2={cy}
                  stroke="#cbd5d1"
                  strokeWidth={1.4}
                  strokeDasharray="4 4"
                />
              )
            })}

            {/* Bars + value labels */}
            {steps.map((s, i) => {
              const cx = inner.x + i * slot + slot / 2
              const x  = cx - barW / 2
              const yTop = yScale(s.to)
              const yBot = yScale(s.from)
              const h = Math.max(2, yBot - yTop)
              const isHovered = hovered === s.id
              return (
                <g key={s.id}
                   onMouseEnter={() => setHovered(s.id)}
                   onMouseLeave={() => setHovered(null)}
                >
                  <rect
                    x={x} y={yTop}
                    width={barW} height={h}
                    rx={4}
                    fill={s.color}
                    opacity={isHovered ? 1 : 0.92}
                    style={{ transition: "opacity 0.15s ease" }}
                  />
                  <text
                    x={cx}
                    y={yTop - 8}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={800}
                    fill="#191c1a"
                    fontFamily="monospace"
                  >
                    {s.value.toFixed(1)}h
                  </text>
                </g>
              )
            })}

            {/* X axis baseline */}
            <line
              x1={inner.x} x2={inner.x + inner.w}
              y1={inner.y + inner.h} y2={inner.y + inner.h}
              stroke="#191c1a" strokeWidth={1.2}
            />

            {/* Category labels + % of calendar — rotated for tight side-by-side fit */}
            {steps.map((s, i) => {
              const cx = inner.x + i * slot + slot / 2
              const isLoss = s.kind === "loss"
              const pct = calendarHours > 0 ? (s.value / calendarHours) * 100 : 0
              return (
                <g key={`l-${s.id}`}>
                  <g transform={`translate(${cx}, ${inner.y + inner.h + 12}) rotate(-30)`}>
                    <text
                      textAnchor="end"
                      fontSize={10}
                      fontWeight={800}
                      fill="#191c1a"
                      fontFamily="'Plus Jakarta Sans', sans-serif"
                    >
                      {s.label}
                    </text>
                    <text
                      y={11}
                      textAnchor="end"
                      fontSize={9}
                      fontWeight={800}
                      fill={isLoss ? s.color : "#6f7a6e"}
                      fontFamily="'IBM Plex Mono', monospace"
                    >
                      {pct.toFixed(1)}%
                    </text>
                  </g>
                </g>
              )
            })}

          </svg>

          {/* Legend — same row style as TrendStrip */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 14 }}>
            <LegendItem swatch={TOTAL_COLOR}  label="Running Level"/>
            <LegendItem swatch={LOSS_COLOR["scheduled-maintenance"]}   label="Sched. Maint"/>
            <LegendItem swatch={LOSS_COLOR["unscheduled-maintenance"]} label="Unsched. Maint"/>
            <LegendItem swatch={LOSS_COLOR["operational-delays"]}      label="Op. Delays"/>
            <LegendItem swatch={LOSS_COLOR.standby}                    label="Standby"/>
            <LegendItem swatch={FINAL_COLOR}                           label="Operating"/>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginLeft: "auto" }}>
              <span style={{ width: 18, height: 0, borderTop: "1.5px dashed #cbd5d1", display: "inline-block" }}/>
              <span style={{ fontSize: 13, fontWeight: 600, color: "#3f493f" }}>Carry-over</span>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}

function LegendItem({ swatch, label }: { swatch: string; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
      <span style={{ width: 12, height: 12, borderRadius: 3, background: swatch }}/>
      <span style={{ fontSize: 13, fontWeight: 600, color: "#3f493f" }}>{label}</span>
    </div>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: "#fff", borderRadius: 16, border: "1px solid rgba(190,202,188,0.25)", overflow: "hidden" }}>
      {children}
    </div>
  )
}

function Header() {
  return (
    <div style={{ padding: "20px 24px", borderBottom: "1px solid #edeeeb" }}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", color: "#00612c", fontFamily: "monospace" }}>
        TIME LOSS WATERFALL
      </div>
      <h3 style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>
        Calendar → Operating — successive deductions
      </h3>
      <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6f7a6e" }}>
        Each loss bar deducts hours from the running level. Numbers below each label show that step&apos;s share of total calendar time.
      </p>
    </div>
  )
}
