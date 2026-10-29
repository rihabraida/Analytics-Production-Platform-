"use client"

import { useMemo, useState } from "react"
import type { QualityEntry, ChemRow } from "@/lib/hooks/useProductionAnalytics"
import { A } from "./palette"

interface Props {
  entries: QualityEntry[]
  start:   Date
  end:     Date
}

type ChemKey = keyof ChemRow

const CHEM: { key: ChemKey; label: string; unit: string; lowerIsBetter: boolean }[] = [
  { key: "bpl",  label: "BPL",  unit: "%",   lowerIsBetter: false },
  { key: "co2",  label: "CO2",  unit: "%",   lowerIsBetter: true  },
  { key: "sio2", label: "SiO2", unit: "%",   lowerIsBetter: true  },
  { key: "mgo",  label: "MgO",  unit: "%",   lowerIsBetter: true  },
  { key: "cd",   label: "Cd",   unit: "ppm", lowerIsBetter: true  },
  { key: "h2o",  label: "H2O",  unit: "%",   lowerIsBetter: true  },
]

function num(s: string | undefined): number | null {
  if (s === undefined || s === null || s === "") return null
  const n = parseFloat(String(s).replace(",", "."))
  return Number.isFinite(n) ? n : null
}

// Spec-compliance grading by percentage deviation in the bad direction.
function complianceTone(actual: number | null, expected: number | null, lowerIsBetter: boolean):
  "ok" | "warn" | "bad" | "na" {
  if (actual === null || expected === null) return "na"
  if (expected === 0) return "ok"
  const dev = ((actual - expected) / Math.abs(expected)) * 100
  const badDev = lowerIsBetter ? dev : -dev   // positive = bad
  if (badDev <= 2)  return "ok"
  if (badDev <= 8)  return "warn"
  return "bad"
}

const TONE_COLOR: Record<"ok" | "warn" | "bad" | "na", string> = {
  ok:   A.primary,
  warn: A.warn,
  bad:  A.error,
  na:   A.surfaceMid,
}

export default function QualityAnalytics({ entries, start, end }: Props) {
  const startKey = start.toISOString().slice(0, 10)
  const endKey   = end.toISOString().slice(0, 10)

  const inWindow = useMemo(
    () =>
      entries
        .filter(e => e.date >= startKey && e.date <= endKey)
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date)),
    [entries, startKey, endKey],
  )

  // BPL evolution series
  const bplSeries = useMemo(() => inWindow.map(e => ({
    date:  e.date,
    raw:   num(e.rawFeed?.bpl),
    fin:   num(e.finalProduct?.bpl),
    exp:   num(e.expectedFinal?.bpl),
    gain:  (() => {
      const g = num(e.gainBpl)
      if (g !== null) return g
      const r = num(e.rawFeed?.bpl), f = num(e.finalProduct?.bpl)
      return r !== null && f !== null ? f - r : null
    })(),
  })), [inWindow])

  // KPI computations
  const gains = bplSeries.map(d => d.gain).filter((g): g is number => g !== null)
  const avgGain = gains.length > 0 ? gains.reduce((s, g) => s + g, 0) / gains.length : null

  const offSpecDays = useMemo(
    () => bplSeries.filter(d => d.fin !== null && d.exp !== null && d.fin < d.exp).length,
    [bplSeries],
  )

  const bestSample = bplSeries.reduce<typeof bplSeries[number] | null>(
    (b, d) => (d.fin !== null && (b === null || (b.fin ?? -Infinity) < d.fin)) ? d : b,
    null,
  )

  return (
    <Card>
      <Header
        kicker="QUALITY"
        title="BPL Evolution & Spec Compliance"
        sub="Raw feed → final product chemistry over time, with element-level deviation from target spec."
      />

      {inWindow.length === 0 ? (
        <Empty msg="No quality samples logged in this window."/>
      ) : (
        <div style={{ padding: "16px 22px 20px", display: "flex", flexDirection: "column", gap: 14 }}>

          {/* KPI strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            <Kpi
              label="Avg BPL Gain"
              value={avgGain !== null ? `${avgGain >= 0 ? "+" : ""}${avgGain.toFixed(2)}` : "—"}
              unit="pp"
              tone={avgGain !== null && avgGain >= 10 ? "primary" : avgGain !== null && avgGain >= 8 ? "warn" : "bad"}
            />
            <Kpi
              label="Samples"
              value={String(inWindow.length).padStart(2, "0")}
              unit={`/ ${daysSpan(start, end)}d`}
            />
            <Kpi
              label="Off-Spec Days"
              value={String(offSpecDays).padStart(2, "0")}
              unit={offSpecDays === 0 ? "clean" : "BPL"}
              tone={offSpecDays === 0 ? "primary" : "bad"}
            />
          </div>

          {/* BPL evolution multi-line */}
          <Section title="BPL Evolution — Raw vs. Final vs. Target">
            <BplEvolution series={bplSeries} bestDate={bestSample?.date ?? null}/>
            <Legend items={[
              { label: "Final Product", color: A.primary,    swatch: "solid" },
              { label: "Raw Feed",       color: A.inkDim,     swatch: "solid" },
              { label: "Target",         color: A.error,      swatch: "dashed" },
              { label: "Gain (Δ BPL)",   color: A.primaryMid, swatch: "fill"   },
            ]}/>
          </Section>

          {/* Element compliance dot matrix */}
          <Section title="Element Compliance vs. Target">
            <ComplianceMatrix entries={inWindow}/>
            <LegendDots/>
          </Section>
        </div>
      )}
    </Card>
  )
}

// ── BPL evolution multi-line ─────────────────────────────────────────

function BplEvolution({ series, bestDate }: {
  series: { date: string; raw: number | null; fin: number | null; exp: number | null; gain: number | null }[]
  bestDate: string | null
}) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 580, H = 200
  const PAD_L = 34, PAD_R = 16, PAD_T = 14, PAD_B = 22
  const innerW = W - PAD_L - PAD_R
  const innerH = H - PAD_T - PAD_B

  const all = series.flatMap(d => [d.raw, d.fin, d.exp].filter((v): v is number => v !== null))
  if (all.length === 0) return null
  const lo = Math.min(...all) - 2
  const hi = Math.max(...all) + 2
  const range = Math.max(1, hi - lo)

  const stepX = series.length > 1 ? innerW / (series.length - 1) : innerW
  const xAt = (i: number) => PAD_L + (series.length > 1 ? i * stepX : innerW / 2)
  const yAt = (v: number) => PAD_T + (1 - (v - lo) / range) * innerH

  const linePath = (vals: (number | null)[]) => {
    let path = ""
    let started = false
    vals.forEach((v, i) => {
      if (v === null) { started = false; return }
      const cmd = !started ? "M" : "L"
      path += `${cmd} ${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)} `
      started = true
    })
    return path.trim()
  }

  // Area between raw & fin (gain visualisation)
  const gainAreaPath = (() => {
    const pts: { x: number; top: number; bot: number }[] = []
    series.forEach((d, i) => {
      if (d.raw !== null && d.fin !== null) pts.push({ x: xAt(i), top: yAt(d.fin), bot: yAt(d.raw) })
    })
    if (pts.length < 2) return null
    return `M ${pts[0].x.toFixed(1)} ${pts[0].top.toFixed(1)} ` +
           pts.slice(1).map(p => `L ${p.x.toFixed(1)} ${p.top.toFixed(1)}`).join(" ") + " " +
           pts.slice().reverse().map(p => `L ${p.x.toFixed(1)} ${p.bot.toFixed(1)}`).join(" ") + " Z"
  })()

  const tickIdx = series.length <= 4
    ? series.map((_, i) => i)
    : [0, Math.floor(series.length / 3), Math.floor((2 * series.length) / 3), series.length - 1]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}
         onMouseLeave={() => setHover(null)}>
      {/* gridlines */}
      {[0, 0.25, 0.5, 0.75, 1].map(t => {
        const y = PAD_T + (1 - t) * innerH
        return (
          <g key={t}>
            <line x1={PAD_L} x2={PAD_L + innerW} y1={y} y2={y} stroke={A.hairline} strokeWidth={1}/>
            <text x={PAD_L - 6} y={y + 3} textAnchor="end" fontSize={9} fontWeight={700} fill={A.inkDim} fontFamily="'IBM Plex Mono', monospace">
              {(lo + range * t).toFixed(0)}
            </text>
          </g>
        )
      })}

      {/* gain area between raw and fin */}
      {gainAreaPath && (
        <path d={gainAreaPath} fill={A.primaryMid} opacity={0.18}/>
      )}

      {/* lines */}
      <path d={linePath(series.map(d => d.exp))} fill="none" stroke={A.error} strokeWidth={1.4} strokeDasharray="4 4" opacity={0.7}/>
      <path d={linePath(series.map(d => d.raw))} fill="none" stroke={A.inkDim}  strokeWidth={1.6} strokeLinejoin="round"/>
      <path d={linePath(series.map(d => d.fin))} fill="none" stroke={A.primary} strokeWidth={2.2} strokeLinejoin="round"/>

      {/* dots on final + best marker */}
      {series.map((d, i) => d.fin !== null && (
        <circle key={i} cx={xAt(i)} cy={yAt(d.fin)} r={d.date === bestDate ? 4 : 2.5}
                fill={d.date === bestDate ? A.primaryDeep : A.primary}
                stroke={d.date === bestDate ? "#fff" : "none"} strokeWidth={d.date === bestDate ? 1.5 : 0}/>
      ))}

      {/* hover marker */}
      {hover !== null && series[hover] && series[hover].fin !== null && (
        <g>
          <line x1={xAt(hover)} x2={xAt(hover)} y1={PAD_T} y2={PAD_T + innerH} stroke={A.ink} strokeWidth={1} opacity={0.4}/>
        </g>
      )}

      {/* invisible hit-cells */}
      {series.map((_, i) => {
        const cellW = stepX * 0.9
        return (
          <rect key={i} x={xAt(i) - cellW / 2} y={PAD_T} width={cellW} height={innerH}
                fill="transparent" onMouseEnter={() => setHover(i)}/>
        )
      })}

      {/* x ticks */}
      {tickIdx.map(i => (
        <text key={i}
          x={xAt(i)} y={H - 6}
          textAnchor="middle" fontSize={9} fontWeight={700}
          fill={A.inkDim} fontFamily="'IBM Plex Mono', monospace"
        >
          {series[i].date.slice(5)}
        </text>
      ))}

      {/* tooltip */}
      {hover !== null && series[hover] && (
        <g>
          {(() => {
            const d = series[hover]
            const tipX = Math.min(W - 138, Math.max(PAD_L, xAt(hover) + 8))
            const tipY = Math.max(PAD_T, (d.fin !== null ? yAt(d.fin) : PAD_T) - 64)
            return (
              <g transform={`translate(${tipX}, ${tipY})`}>
                <rect width={130} height={60} rx={5} fill={A.ink} opacity={0.92}/>
                <text x={8} y={14} fontSize={10} fontWeight={800} fill="#fff" fontFamily="'IBM Plex Mono', monospace">{d.date}</text>
                <text x={8} y={28} fontSize={10} fill="#cbd5d1" fontFamily="'IBM Plex Mono', monospace">
                  Final {d.fin !== null ? d.fin.toFixed(1) : "—"} · Raw {d.raw !== null ? d.raw.toFixed(1) : "—"}
                </text>
                <text x={8} y={42} fontSize={10} fill="#cbd5d1" fontFamily="'IBM Plex Mono', monospace">
                  Target {d.exp !== null ? d.exp.toFixed(1) : "—"}
                </text>
                <text x={8} y={55} fontSize={10} fontWeight={800} fill="#99f7ab" fontFamily="'IBM Plex Mono', monospace">
                  Δ {d.gain !== null ? `${d.gain >= 0 ? "+" : ""}${d.gain.toFixed(2)} pp` : "—"}
                </text>
              </g>
            )
          })()}
        </g>
      )}
    </svg>
  )
}

// ── Compliance dot matrix ────────────────────────────────────────────

function ComplianceMatrix({ entries }: { entries: QualityEntry[] }) {
  // Each row = element. Each col = sample day.
  const colW = 18
  const rowH = 22
  const labelW = 56
  const w = labelW + entries.length * colW
  const h = CHEM.length * rowH + 18

  return (
    <div style={{ overflowX: "auto", paddingBottom: 4 }}>
      <svg viewBox={`0 0 ${w} ${h}`} width={Math.max(w, 280)} height={h} style={{ display: "block" }}>
        {/* date headers */}
        {entries.map((e, i) => (
          <text key={i}
            x={labelW + i * colW + colW / 2}
            y={12}
            textAnchor="middle"
            fontSize={8}
            fontWeight={700}
            fill={A.inkDim}
            fontFamily="'IBM Plex Mono', monospace"
            transform={`rotate(-45 ${labelW + i * colW + colW / 2} 12)`}
          >
            {e.date.slice(5)}
          </text>
        ))}
        {/* rows */}
        {CHEM.map((c, ri) => {
          const y = 22 + ri * rowH
          return (
            <g key={c.key}>
              <text x={labelW - 8} y={y + 13} textAnchor="end" fontSize={10} fontWeight={800} fill={A.ink}>
                {c.label}
                <tspan fontSize={8} fontWeight={600} fill={A.inkDim} dx={3}>{c.unit}</tspan>
              </text>
              {entries.map((e, ci) => {
                const actual   = num(e.finalProduct?.[c.key])
                const expected = num(e.expectedFinal?.[c.key])
                const tone     = complianceTone(actual, expected, c.lowerIsBetter)
                const cx = labelW + ci * colW + colW / 2
                const cy = y + 10
                return (
                  <g key={ci}>
                    <title>
                      {`${c.label} ${e.date}: ${actual !== null ? actual : "—"} vs target ${expected !== null ? expected : "—"}`}
                    </title>
                    <rect
                      x={cx - 6} y={cy - 6}
                      width={12} height={12} rx={3}
                      fill={TONE_COLOR[tone]}
                      opacity={tone === "na" ? 0.4 : 0.9}
                    />
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ── Helpers / chrome ─────────────────────────────────────────────────

function daysSpan(start: Date, end: Date) {
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000))
}

function Kpi({ label, value, unit, tone }: {
  label: string; value: string; unit: string; tone?: "primary" | "warn" | "bad"
}) {
  const color = tone === "primary" ? A.primary : tone === "warn" ? A.warn : tone === "bad" ? A.error : A.ink
  const bar   = tone === "primary" ? A.primary : tone === "warn" ? A.warn : tone === "bad" ? A.error : A.inkMuted
  return (
    <div style={{
      background: A.surfaceLow, padding: "10px 12px", borderRadius: 8,
      borderLeft: `3px solid ${bar}`,
    }}>
      <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.12em", color: A.inkDim, textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ marginTop: 4, display: "flex", alignItems: "baseline", gap: 4 }}>
        <span style={{
          fontSize: 19, fontWeight: 900, color,
          fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "-0.02em", lineHeight: 1,
        }}>{value}</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: A.inkDim }}>{unit}</span>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{
        fontSize: 9.5, fontWeight: 800, letterSpacing: "0.14em",
        color: A.inkDim, textTransform: "uppercase", marginBottom: 6,
      }}>{title}</div>
      {children}
    </div>
  )
}

function Legend({ items }: { items: { label: string; color: string; swatch: "solid" | "dashed" | "fill" }[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 6 }}>
      {items.map(i => (
        <div key={i.label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          {i.swatch === "solid" && <span style={{ width: 16, height: 2, background: i.color, display: "inline-block" }}/>}
          {i.swatch === "dashed" && <span style={{ width: 16, height: 0, borderTop: `1.5px dashed ${i.color}`, display: "inline-block" }}/>}
          {i.swatch === "fill"  && <span style={{ width: 12, height: 8, background: i.color, opacity: 0.35, borderRadius: 2, display: "inline-block" }}/>}
          <span style={{ fontSize: 10.5, fontWeight: 700, color: A.inkMuted }}>{i.label}</span>
        </div>
      ))}
    </div>
  )
}

function LegendDots() {
  const items = [
    { label: "On spec",   color: A.primary },
    { label: "Slight",    color: A.warn    },
    { label: "Off spec",  color: A.error   },
  ]
  return (
    <div style={{ display: "flex", gap: 12, marginTop: 6 }}>
      {items.map(i => (
        <div key={i.label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: i.color, opacity: 0.9, display: "inline-block" }}/>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: A.inkMuted }}>{i.label}</span>
        </div>
      ))}
    </div>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: A.card,
      borderRadius: 14,
      border: `1px solid ${A.border}`,
      overflow: "hidden",
      display: "flex", flexDirection: "column",
    }}>{children}</div>
  )
}

function Header({ kicker, title, sub }: { kicker: string; title: string; sub: string }) {
  return (
    <div style={{ padding: "16px 22px", borderBottom: `1px solid ${A.hairline}` }}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", color: A.primary, fontFamily: "'IBM Plex Mono', monospace" }}>
        {kicker}
      </div>
      <h3 style={{ margin: "4px 0 0", fontSize: 16, fontWeight: 800, letterSpacing: "-0.02em", color: A.ink }}>
        {title}
      </h3>
      <p style={{ margin: "4px 0 0", fontSize: 11.5, color: A.inkDim }}>{sub}</p>
    </div>
  )
}

function Empty({ msg }: { msg: string }) {
  return <div style={{ padding: 40, textAlign: "center", color: A.inkDim, fontSize: 12.5 }}>{msg}</div>
}
