"use client"

import type { ParetoItem } from "@/lib/hooks/useAnalyticsExtras"
import { REASON_COLOR } from "./palette"

interface Props {
  items: ParetoItem[]
  totalHours: number
}

const CHART_W = 1000
const CHART_H = 360
const PAD_L   = 64
const PAD_R   = 64
const PAD_T   = 36
const PAD_B   = 88

export default function LossPareto({ items, totalHours }: Props) {
  const inner = {
    x: PAD_L,
    y: PAD_T,
    w: CHART_W - PAD_L - PAD_R,
    h: CHART_H - PAD_T - PAD_B,
  }

  if (items.length === 0) {
    return (
      <Card>
        <Header />
        <div style={{ padding: 48, textAlign: "center", color: "#6f7a6e", fontSize: 13 }}>
          No downtime events in the selected window — Pareto chart unavailable.
        </div>
      </Card>
    )
  }

  const maxHours = Math.max(...items.map(i => i.hours))
  const barW = inner.w / items.length
  const gap  = Math.min(20, barW * 0.25)

  // Cumulative line points (anchored at left edge of each bar)
  const linePoints = items.map((it, i) => {
    const x = inner.x + i * barW + barW / 2
    const y = inner.y + (1 - it.cumulativePercentage / 100) * inner.h
    return { x, y, item: it }
  })
  const linePath = linePoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ")

  // 80% reference line
  const eightyY = inner.y + 0.2 * inner.h

  return (
    <Card>
      <Header />
      <div style={{ padding: "16px 24px 24px" }}>
        <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} style={{ width: "100%", height: "auto", display: "block" }}>
          {/* Y axis grid */}
          {[0, 0.25, 0.5, 0.75, 1].map(t => {
            const y = inner.y + (1 - t) * inner.h
            return (
              <g key={t}>
                <line x1={inner.x} x2={inner.x + inner.w} y1={y} y2={y} stroke="#edeeeb" strokeWidth={1}/>
                <text x={inner.x - 10} y={y + 4} textAnchor="end" fontSize={12} fontWeight={700} fontFamily="monospace" fill="#3f493f">
                  {(maxHours * t).toFixed(0)}h
                </text>
                <text x={inner.x + inner.w + 10} y={y + 4} textAnchor="start" fontSize={12} fontWeight={700} fontFamily="monospace" fill="#3f493f">
                  {Math.round(t * 100)}%
                </text>
              </g>
            )
          })}

          {/* 80% line */}
          <line x1={inner.x} x2={inner.x + inner.w} y1={eightyY} y2={eightyY} stroke="#ba1a1a" strokeWidth={1.5} strokeDasharray="5 5" opacity={0.6}/>
          <text x={inner.x + inner.w} y={eightyY - 8} textAnchor="end" fontSize={11} fontWeight={800} fill="#ba1a1a" letterSpacing="0.08em" fontFamily="monospace">
            80% LINE
          </text>

          {/* Bars */}
          {items.map((it, i) => {
            const barH = (it.hours / maxHours) * inner.h
            const x = inner.x + i * barW + gap / 2
            const y = inner.y + inner.h - barH
            const w = barW - gap
            const color = REASON_COLOR[it.reason] ?? "#6b7280"
            return (
              <g key={it.reason}>
                <rect x={x} y={y} width={w} height={barH} rx={4} fill={color} opacity={0.92}/>
                <text x={x + w / 2} y={y - 8} textAnchor="middle" fontSize={13} fontWeight={800} fill="#191c1a" fontFamily="monospace">
                  {it.hours.toFixed(1)}h
                </text>
              </g>
            )
          })}

          {/* Cumulative line */}
          <path d={linePath} fill="none" stroke="#191c1a" strokeWidth={2.5} strokeLinejoin="round"/>
          {linePoints.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={5} fill="#fff" stroke="#191c1a" strokeWidth={2.5}/>
              <text x={p.x} y={p.y - 12} textAnchor="middle" fontSize={12} fontWeight={800} fontFamily="monospace" fill="#191c1a">
                {p.item.cumulativePercentage.toFixed(0)}%
              </text>
            </g>
          ))}

          {/* X axis labels */}
          {items.map((it, i) => {
            const x = inner.x + i * barW + barW / 2
            const y = inner.y + inner.h + 18
            return (
              <g key={it.reason} transform={`translate(${x}, ${y}) rotate(-22)`}>
                <text textAnchor="end" fontSize={13} fontWeight={700} fill="#191c1a" fontFamily="'Plus Jakarta Sans', sans-serif">
                  {it.label}
                </text>
                <text y={16} textAnchor="end" fontSize={11} fontWeight={600} fill="#6f7a6e" fontFamily="monospace">
                  {it.count} event{it.count > 1 ? "s" : ""}
                </text>
              </g>
            )
          })}
        </svg>

        <div style={{ marginTop: 14, fontSize: 13, color: "#3f493f" }}>
          Total downtime in window: <strong style={{ color: "#191c1a", fontFamily: "monospace" }}>{totalHours.toFixed(1)}h</strong>
          {" "}across {items.length} categor{items.length === 1 ? "y" : "ies"}.
        </div>
      </div>
    </Card>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: "#fff", borderRadius: 16,
      border: "1px solid rgba(190,202,188,0.25)",
      overflow: "hidden",
    }}>
      {children}
    </div>
  )
}

function Header() {
  return (
    <div style={{ padding: "20px 24px", borderBottom: "1px solid #edeeeb" }}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", color: "#00612c", fontFamily: "monospace" }}>
        PARETO ANALYSIS
      </div>
      <h3 style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>
        Downtime Causes — sorted by impact
      </h3>
      <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6f7a6e" }}>
        Bars show hours lost per reason. Black line shows the cumulative share of total downtime — focus on the categories left of the 80% line.
      </p>
    </div>
  )
}
