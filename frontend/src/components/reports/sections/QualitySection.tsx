"use client"

import { useEffect } from "react"
import Frame, { SectionBanner } from "./Frame"
import type { SectionProps } from "./types"

// Spec direction:
//   "max" → in spec when value <= limit          (lower is better)
//   "min" → in spec when value >= limit          (higher is better)
//   "range" → in spec when low <= value <= high
type Spec =
  | { kind: "min";   limit: number;       text: string }
  | { kind: "max";   limit: number;       text: string }
  | { kind: "range"; low: number; high: number; text: string }

interface Row {
  parameter: string
  unit:      string
  raw:       number
  final:     number
  expected:  number
  spec:      Spec
}

const ROWS: Row[] = [
  { parameter: "BPL",  unit: "%",   raw: 57.92, final: 66.44, expected: 68.56, spec: { kind: "min", limit: 65,   text: "≥ 65"      } },
  { parameter: "CO₂",  unit: "%",   raw:  5.65, final:  4.95, expected:  4.92, spec: { kind: "max", limit: 5.0,  text: "≤ 5,0"     } },
  { parameter: "SiO₂", unit: "%",   raw: 11.12, final:  6.99, expected:  4.82, spec: { kind: "max", limit: 7.5,  text: "≤ 7,5"     } },
  { parameter: "MgO",  unit: "%",   raw:  1.33, final:  0.62, expected:  0.67, spec: { kind: "max", limit: 1.0,  text: "≤ 1,0"     } },
  { parameter: "Cd",   unit: "ppm", raw: 12.76, final:  8.35, expected:  8.31, spec: { kind: "max", limit: 15.0, text: "≤ 15"      } },
  { parameter: "H₂O",  unit: "%",   raw: 10.95, final:  9.10, expected:  9.00, spec: { kind: "range", low: 8.0, high: 10.0, text: "8 – 10" } },
]

const fmt = (n: number) => Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",")
const gainBpl = (ROWS[0].final - ROWS[0].raw).toFixed(2).replace(".", ",")
const cdReduction = (ROWS[4].raw - ROWS[4].final).toFixed(2).replace(".", ",")

function isInSpec(value: number, spec: Spec): boolean {
  if (spec.kind === "min")   return value >= spec.limit
  if (spec.kind === "max")   return value <= spec.limit
  return value >= spec.low && value <= spec.high
}

const inSpecCount = ROWS.filter(r => isInSpec(r.final, r.spec)).length

const C = {
  primary:      "#00612c",
  primaryDark:  "#0b3d1b",
  primarySoft:  "#e0efe1",
  primaryTint:  "#f3f8f0",
  ok:           "#00803a",
  okBg:         "#dcf2e2",
  fail:         "#b91c1c",
  failBg:       "#fde2e1",
  text:         "#0f172a",
  textMuted:    "#3f493f",
  border:       "#cfdcce",
  borderSoft:   "#e3ebe2",
}

export default function QualitySection({ ctx, onReady }: SectionProps) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { onReady() }, [])

  const date = new Date(ctx.report.rangeEnd).toLocaleDateString("fr-FR")

  return (
    <Frame title={`Daily Report ${ctx.report.site || "BBP"} : ${date}`} date={date}>
      <SectionBanner>Quality results</SectionBanner>

      {/* Parameter table */}
      <div style={{
        background: "#fff",
        border: `1px solid ${C.border}`,
        borderRadius: 10,
        overflow: "hidden",
        boxShadow: "0 1px 0 rgba(0,97,44,0.04)",
      }}>
        <table style={{
          borderCollapse: "collapse",
          width: "100%",
          fontSize: 12.5,
        }}>
          <colgroup>
            <col style={{ width: "13%" }}/>
            <col style={{ width:  "9%" }}/>
            <col style={{ width: "13%" }}/>
            <col style={{ width: "13%" }}/>
            <col style={{ width: "13%" }}/>
            <col style={{ width: "16%" }}/>
            <col style={{ width: "13%" }}/>
            <col style={{ width: "10%" }}/>
          </colgroup>
          <thead>
            <tr style={{ background: C.primary, color: "#fff" }}>
              <th style={th}>Parameter</th>
              <th style={th}>Unit</th>
              <th style={thNum}>Raw Feed</th>
              <th style={thNum}>Final</th>
              <th style={thNum}>Expected</th>
              <th style={thNum}>Spec</th>
              <th style={thNum}>Δ Raw → Final</th>
              <th style={th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r, i) => {
              const ok = isInSpec(r.final, r.spec)
              const delta = r.final - r.raw
              const deltaSign = delta > 0 ? "+" : ""
              return (
                <tr key={r.parameter} style={{
                  background: i % 2 === 0 ? "#ffffff" : C.primaryTint,
                }}>
                  <td style={tdParam}>{r.parameter}</td>
                  <td style={tdUnit}>{r.unit}</td>
                  <td style={tdNum}>{fmt(r.raw)}</td>
                  <td style={{ ...tdNum, fontWeight: 800, color: C.primaryDark }}>{fmt(r.final)}</td>
                  <td style={tdNum}>{fmt(r.expected)}</td>
                  <td style={{ ...tdNum, color: C.textMuted }}>{r.spec.text}</td>
                  <td style={{
                    ...tdNum,
                    fontWeight: 700,
                    color: r.parameter === "BPL" ? C.ok : (delta < 0 ? C.ok : C.textMuted),
                  }}>
                    {deltaSign}{fmt(delta)}
                  </td>
                  <td style={td}>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 5,
                      padding: "3px 9px", borderRadius: 999,
                      background: ok ? C.okBg : C.failBg,
                      color: ok ? C.ok : C.fail,
                      fontSize: 10, fontWeight: 800, letterSpacing: "0.06em",
                      textTransform: "uppercase",
                    }}>
                      <span style={{
                        width: 6, height: 6, borderRadius: "50%",
                        background: ok ? C.ok : C.fail,
                        display: "inline-block",
                      }}/>
                      {ok ? "In spec" : "Out of spec"}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* KPI summary strip */}
      <div style={{
        marginTop: 10,
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: 10,
      }}>
        <KpiPill label="In-spec parameters" value={`${inSpecCount} / ${ROWS.length}`} accent={C.ok}/>
        <KpiPill label="BPL upgrade"        value={`+${gainBpl} pts`}                  accent={C.primary}/>
        <KpiPill label="Cd reduction"       value={`−${cdReduction} ppm`}              accent="#7a5200"/>
      </div>

      {/* Quality analysis chart — raw vs final vs expected */}
      <div style={{
        flex: 1, minHeight: 0, marginTop: 10,
        background: C.primaryTint,
        border: `1px solid ${C.borderSoft}`,
        borderRadius: 10,
        padding: "8px 12px 10px",
        display: "flex", flexDirection: "column",
      }}>
        <div style={{
          textAlign: "center", fontSize: 13, fontWeight: 800,
          color: C.primaryDark, marginBottom: 2,
        }}>
          Quality analysis — Raw vs Final vs Expected
        </div>
        <div style={{
          display: "flex", justifyContent: "center", gap: 18,
          fontSize: 9.5, fontWeight: 700, color: C.text, marginBottom: 2,
        }}>
          <LegendSwatch color="#c9a13a" label="Raw Feed"/>
          <LegendSwatch color={C.primary} label="Final Concentrate"/>
          <LegendSwatch color="#5b8bb7" label="Expected"/>
        </div>
        <div style={{ flex: 1, minHeight: 0 }}>
          <QualityComparisonChart rows={ROWS}/>
        </div>
      </div>
    </Frame>
  )
}

function KpiPill({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div style={{
      background: "#fff",
      border: `1px solid ${C.borderSoft}`,
      borderRadius: 10,
      padding: "8px 14px",
      display: "flex", alignItems: "center", gap: 12,
    }}>
      <span style={{
        width: 4, height: 28, borderRadius: 2,
        background: accent,
        display: "inline-block", flexShrink: 0,
      }}/>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 9.5, fontWeight: 800, color: C.textMuted,
          letterSpacing: "0.10em", textTransform: "uppercase",
        }}>{label}</div>
        <div style={{
          fontSize: 18, fontWeight: 900, color: accent,
          letterSpacing: "-0.02em",
        }}>{value}</div>
      </div>
    </div>
  )
}

function LegendSwatch({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <span style={{ width: 12, height: 7, background: color, display: "inline-block" }}/>
      {label}
    </span>
  )
}

function QualityComparisonChart({ rows }: { rows: Row[] }) {
  // Each parameter normalised to its own scale so the six are comparable
  // side-by-side regardless of unit (% vs ppm).
  const W = 880, H = 200
  const pad = { l: 24, r: 8, t: 12, b: 24 }
  const innerW = W - pad.l - pad.r
  const innerH = H - pad.t - pad.b

  const slotW = innerW / rows.length
  const barW = slotW * 0.22
  const groupSpacing = 1

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <line x1={pad.l} y1={pad.t + innerH} x2={W - pad.r} y2={pad.t + innerH}
        stroke="#9aa49d" strokeWidth={0.6}/>
      <line x1={pad.l} y1={pad.t + innerH / 2} x2={W - pad.r} y2={pad.t + innerH / 2}
        stroke="#dde2d7" strokeWidth={0.4} strokeDasharray="3 2"/>

      {rows.map((r, i) => {
        const maxV = Math.max(r.raw, r.final, r.expected) || 1
        const slotX = pad.l + i * slotW + slotW / 2
        const xs: [number, number, string][] = [
          [r.raw,      slotX - barW - groupSpacing - barW, "#c9a13a"],
          [r.final,    slotX - barW / 2,                   C.primary],
          [r.expected, slotX + barW / 2 + groupSpacing,    "#5b8bb7"],
        ]
        return (
          <g key={r.parameter}>
            {xs.map(([val, x, fill], k) => {
              const h = (val / maxV) * innerH
              const y = pad.t + innerH - h
              return (
                <g key={k}>
                  <rect x={x} y={y} width={barW} height={h} fill={fill} rx={1.2}/>
                  <text x={x + barW / 2} y={y - 2} fontSize={7.5} fontWeight={700}
                    fill={C.text} textAnchor="middle">
                    {fmt(val)}
                  </text>
                </g>
              )
            })}
            <text x={slotX} y={pad.t + innerH + 13} fontSize={11} fontWeight={800}
              fill={C.text} textAnchor="middle">{r.parameter}</text>
            <text x={slotX} y={pad.t + innerH + 22} fontSize={9} fill={C.textMuted} textAnchor="middle">
              ({r.unit})
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// ─── shared cell styles ───────────────────────────────────────────────────

const th: React.CSSProperties = {
  padding: "10px 10px",
  fontSize: 10.5,
  fontWeight: 800,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  textAlign: "left",
  borderRight: "1px solid rgba(255,255,255,0.16)",
}
const thNum: React.CSSProperties = { ...th, textAlign: "right" }

const td: React.CSSProperties = {
  padding: "9px 10px",
  color: C.text,
  borderTop: `1px solid ${C.borderSoft}`,
  textAlign: "left",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}
const tdParam: React.CSSProperties = {
  ...td,
  fontSize: 13,
  fontWeight: 800,
  color: C.primaryDark,
}
const tdUnit: React.CSSProperties = {
  ...td,
  fontSize: 11,
  color: C.textMuted,
  fontFamily: "'IBM Plex Mono', monospace",
}
const tdNum: React.CSSProperties = {
  ...td,
  textAlign: "right",
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: 12.5,
  fontVariantNumeric: "tabular-nums",
}
