"use client"

import { useEffect } from "react"
import Frame, { SectionBanner } from "./Frame"
import type { SectionProps } from "./types"

// All values reference-grade until the production/reagent modules ship.
const METRICS = [
  { label: "Raw Product",  unit: "thc",  value: "11373", target: "13800t",  pct: 82  },
  { label: "Final Product",unit: "tsm",  value: "7193",  target: "8000t",   pct: 90  },
  { label: "Sterile",      unit: "t",    value: "1033",  target: "",         pct: 0   },
  { label: "YIELD RP%",    unit: "",     value: "71%",   target: "70,02%",  pct: 101 },
  { label: "% RMETAL%",    unit: "",     value: "81,5%", target: "101,4%",  pct: 80  },
  { label: "Running Hours",unit: "",     value: "20,40h",target: "21,1h 97%", pct: 97 },
  { label: "Flow Rate",    unit: "thc",  value: "558 t/h", target: "686t/h 81%", pct: 81 },
] as const

const REAGENTS = [
  { label: "Dosage Amine",     value: "28",  unit: "(g/ts EC)", target: "120g/t", pct: 23 },
  { label: "Dosage Acide",     value: "134", unit: "(g/ts EC)", target: "400g/t", pct: 34 },
  { label: "Dosage Ester",     value: "21",  unit: "(g/ts EC)", target: "120g/t", pct: 17 },
  { label: "Dosage Floccuent", value: "12",  unit: "(g/tsm)",   target: "20g/t",  pct: 59 },
] as const

const MONTHLY_PRODUCTION = [
  6280, 5645, 6735, 7751, 4939, 7286, 6785, 5445, 3023, 8187,
  6667, 3630, 4004, 4426, 6118, 6004, 5928, 5879, 5740, 5201,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
]
const PRODUCTION_TARGET = 8000

const MONTHLY_BPL_RAW = [
  58.5, 58.4, 59.1, 58.6, 58.8, 0, 0, 56.9, 56.5, 56.8,
  57.3, 57.1, 56.9, 57.0, 57.5, 57.4, 57.8, 59.4, 58.6, 61.2,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
]
const MONTHLY_BPL_FINAL = [
  70.4, 70.6, 70.1, 70.0, 67.8, 0, 0, 67.8, 67.5, 67.9,
  68.2, 68.5, 68.8, 68.4, 68.7, 68.5, 69.2, 69.0, 69.3, 68.5,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
]
const BPL_RAW_REF   = 55
const BPL_FINAL_REF = 68

export default function ProductionSection({ ctx, onReady }: SectionProps) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { onReady() }, [])

  const date = new Date(ctx.report.rangeEnd).toLocaleDateString("fr-FR")

  return (
    <Frame title={`Daily Report ${ctx.report.site || "BBP"} : ${date}`} date={date}>
      {/* Production Metrics */}
      <SectionBanner>Production Metrics</SectionBanner>
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(7, 1fr)",
        gap: 6,
        padding: "10px 12px",
        background: "rgba(217, 235, 198, 0.45)",
        border: "1px solid rgba(0,97,44,0.15)",
        borderRadius: 8,
        marginBottom: 10,
      }}>
        {METRICS.map(m => (
          <div key={m.label} style={{ textAlign: "center", padding: "0 4px", borderRight: "1px dashed rgba(0,97,44,0.18)" }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "#0d2e6e", letterSpacing: "0.02em" }}>
              {m.label}{m.unit && <span style={{ opacity: 0.7 }}>({m.unit})</span>}
            </div>
            <div style={{
              fontSize: 19, fontWeight: 900,
              color: "#0d2e6e", letterSpacing: "-0.02em",
              marginTop: 2, lineHeight: 1.1,
            }}>
              {m.value}
            </div>
            <div style={{
              fontSize: 10, fontWeight: 700, color: "#1b1c1c",
              opacity: 0.7, marginTop: 2,
            }}>
              {m.target}
            </div>
          </div>
        ))}
      </div>

      {/* Reagent Consumption */}
      <SectionBanner>Reagent Consumption</SectionBanner>
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: 6,
        padding: "8px 12px",
        background: "rgba(217, 235, 198, 0.35)",
        border: "1px solid rgba(0,97,44,0.12)",
        borderRadius: 8,
        marginBottom: 12,
      }}>
        {REAGENTS.map(r => (
          <div key={r.label} style={{ textAlign: "center", borderRight: "1px dashed rgba(0,97,44,0.18)" }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#0d2e6e" }}>{r.label} {r.unit}</div>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 8, marginTop: 2 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#1b1c1c", opacity: 0.7 }}>{r.target}</span>
              <span style={{ fontSize: 26, fontWeight: 900, color: "#0d2e6e", letterSpacing: "-0.02em" }}>{r.value}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#0d2e6e" }}>{r.pct}%</span>
            </div>
          </div>
        ))}
      </div>

      {/* Two charts side-by-side */}
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, minHeight: 0 }}>
        <ChartCard
          title="Monthly Production (tsm)"
          legend={<>
            <LegendSwatch color="#e2823b" label="Production Usine SL3 (tsm)"/>
            <LegendSwatch color="#9ca3af" label="Daily Target (tsm)"/>
          </>}
        >
          <ProductionBarChart values={MONTHLY_PRODUCTION} target={PRODUCTION_TARGET}/>
        </ChartCard>
        <ChartCard
          title="Monthly Quality ( BPL)"
          legend={<>
            <LegendSwatch color="#f1c84a" label="BPL Raw product"/>
            <LegendSwatch color="#1f7a3a" label="BPL Final product"/>
          </>}
        >
          <BplBarChart raw={MONTHLY_BPL_RAW} final={MONTHLY_BPL_FINAL} rawRef={BPL_RAW_REF} finalRef={BPL_FINAL_REF}/>
        </ChartCard>
      </div>
    </Frame>
  )
}

function ChartCard({ title, legend, children }: {
  title: string
  legend: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div style={{
      display: "flex", flexDirection: "column",
      minHeight: 0,
      background: "rgba(217, 235, 198, 0.35)",
      border: "1px solid rgba(0,97,44,0.12)",
      borderRadius: 8,
      padding: "6px 8px 8px",
    }}>
      <div style={{
        textAlign: "center", marginBottom: 2,
        fontSize: 13, fontWeight: 800, color: "#0d2e6e",
      }}>{title}</div>
      <div style={{
        display: "flex", justifyContent: "center", gap: 14,
        marginBottom: 4, fontSize: 9, fontWeight: 700, color: "#1b1c1c",
      }}>
        {legend}
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        {children}
      </div>
    </div>
  )
}

function LegendSwatch({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <span style={{ width: 12, height: 6, background: color, display: "inline-block" }}/>
      {label}
    </span>
  )
}

// ──────────────────────────────────────────────────────────────────────────
// Charts — pure SVG so puppeteer doesn't need extra libraries.
// ──────────────────────────────────────────────────────────────────────────

function ProductionBarChart({ values, target }: { values: number[]; target: number }) {
  const W = 540, H = 220
  const pad = { l: 30, r: 6, t: 8, b: 16 }
  const innerW = W - pad.l - pad.r
  const innerH = H - pad.t - pad.b
  const yMax  = 9000
  const yStep = 1000

  const barW = innerW / values.length - 2
  const x = (i: number) => pad.l + i * (innerW / values.length) + 1

  const yScale = (v: number) => pad.t + innerH - (v / yMax) * innerH

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      {Array.from({ length: yMax / yStep + 1 }, (_, i) => i * yStep).map(v => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={yScale(v)} y2={yScale(v)} stroke="#cfd9c8" strokeWidth={0.4}/>
          <text x={pad.l - 4} y={yScale(v) + 3} fontSize={8} fill="#1b1c1c" textAnchor="end">{v}</text>
        </g>
      ))}

      <line x1={pad.l} x2={W - pad.r} y1={yScale(target)} y2={yScale(target)} stroke="#9ca3af" strokeWidth={1.2}/>

      {values.map((v, i) => {
        const h  = v > 0 ? Math.max(1, (v / yMax) * innerH) : 0
        const y  = pad.t + innerH - h
        const xc = x(i)
        return (
          <g key={i}>
            {v > 0 && (
              <rect x={xc} y={y} width={barW} height={h} fill="#e2823b" rx={1.2}/>
            )}
            {v > 0 && (
              <text x={xc + barW / 2} y={y - 2} fontSize={6} fontWeight={700} fill="#1b1c1c" textAnchor="middle">{v}</text>
            )}
            {v === 0 && (
              <text x={xc + barW / 2} y={pad.t + innerH - 1} fontSize={6} fontWeight={700} fill="#1b1c1c" textAnchor="middle">0</text>
            )}
            {(i + 1) % 2 === 1 && (
              <text x={xc + barW / 2} y={H - 4} fontSize={7} fill="#1b1c1c" textAnchor="middle">{i + 1}</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function BplBarChart({ raw, final, rawRef, finalRef }: {
  raw: number[]; final: number[]; rawRef: number; finalRef: number
}) {
  const W = 540, H = 220
  const pad = { l: 26, r: 6, t: 8, b: 16 }
  const innerW = W - pad.l - pad.r
  const innerH = H - pad.t - pad.b
  const yMin = 40, yMax = 75, yStep = 5

  const len = Math.min(raw.length, final.length)
  const slotW = innerW / len
  const barW = slotW * 0.36
  const x = (i: number, group: 0 | 1) => pad.l + i * slotW + slotW / 2 + (group === 0 ? -barW - 0.5 : 0.5)

  const yScale = (v: number) => pad.t + innerH - ((v - yMin) / (yMax - yMin)) * innerH

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      {Array.from({ length: (yMax - yMin) / yStep + 1 }, (_, i) => yMin + i * yStep).map(v => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={yScale(v)} y2={yScale(v)} stroke="#cfd9c8" strokeWidth={0.4}/>
          <text x={pad.l - 4} y={yScale(v) + 3} fontSize={8} fill="#1b1c1c" textAnchor="end">{v.toFixed(2).replace(".", ",")}</text>
        </g>
      ))}

      <line x1={pad.l} x2={W - pad.r} y1={yScale(rawRef)}   y2={yScale(rawRef)}   stroke="#c9a13a" strokeWidth={1.4}/>
      <line x1={pad.l} x2={W - pad.r} y1={yScale(finalRef)} y2={yScale(finalRef)} stroke="#1f7a3a" strokeWidth={1.4}/>

      {Array.from({ length: len }, (_, i) => {
        const r = raw[i], f = final[i]
        return (
          <g key={i}>
            {r > 0 && (
              <rect x={x(i, 0)} y={yScale(r)} width={barW} height={(pad.t + innerH) - yScale(r)} fill="#f1c84a"/>
            )}
            {f > 0 && (
              <rect x={x(i, 1)} y={yScale(f)} width={barW} height={(pad.t + innerH) - yScale(f)} fill="#1f7a3a"/>
            )}
            {(i + 1) % 2 === 1 && (
              <text x={pad.l + i * slotW + slotW / 2} y={H - 4} fontSize={7} fill="#1b1c1c" textAnchor="middle">{i + 1}</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
