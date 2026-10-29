"use client"

import { useMemo, useState } from "react"
import type { StockEntry } from "@/lib/hooks/useProductionAnalytics"
import { A, PRODUCT_COLOR } from "./palette"

interface Props {
  entries: StockEntry[]
  start:   Date
  end:     Date
}

const EQUIPMENT = ["ST110", "SL130", "RL2"] as const
type EquipmentKey = typeof EQUIPMENT[number]

const EQUIPMENT_LABEL: Record<EquipmentKey, string> = {
  ST110: "ST110",
  SL130: "SL130",
  RL2:   "RL2",
}

const EQUIPMENT_SUB: Record<EquipmentKey, string> = {
  ST110: "Stacker",
  SL130: "Stacker Lavé",
  RL2:   "Reclaimer",
}

const PRODUCTS = ["TBT", "TBH", "TBS", "MIX"] as const
type ProductKey = typeof PRODUCTS[number]

function num(s: string | undefined): number | null {
  if (s === undefined || s === null || s === "") return null
  const n = parseFloat(String(s).replace(",", "."))
  return Number.isFinite(n) ? n : null
}

// Day-key list spanning [start..end] inclusive (UTC date strings).
function daysBetween(start: Date, end: Date): string[] {
  const out: string[] = []
  const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()))
  const final = new Date(Date.UTC(end.getUTCFullYear(),   end.getUTCMonth(),   end.getUTCDate()))
  while (d <= final) {
    out.push(d.toISOString().slice(0, 10))
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return out
}

// Production for a (sorted) sequence of readings = sum of positive deltas.
function deltaSum(rows: { totalizer: number | null; type: string }[]) {
  let total = 0
  const byType: Record<string, number> = {}
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1].totalizer
    const b = rows[i].totalizer
    if (a === null || b === null) continue
    const d = b - a
    if (d <= 0) continue
    total += d
    const tp = rows[i].type || "MIX"
    byType[tp] = (byType[tp] ?? 0) + d
  }
  return { total, byType }
}

export default function ProductionAnalytics({ entries, start, end }: Props) {
  const startKey = start.toISOString().slice(0, 10)
  const endKey   = end.toISOString().slice(0, 10)

  const inWindow = useMemo(
    () => entries.filter(e => e.date >= startKey && e.date <= endKey),
    [entries, startKey, endKey],
  )

  // Daily totals per product type (sum across all equipment).
  // Days with no entries appear as zeros so the trend is continuous.
  const daily = useMemo(() => {
    const days = daysBetween(start, end)
    const byDay = new Map<string, Record<ProductKey, number> & { total: number }>()
    for (const d of days) {
      byDay.set(d, { TBT: 0, TBH: 0, TBS: 0, MIX: 0, total: 0 })
    }

    const grouped = new Map<string, StockEntry[]>()
    for (const e of inWindow) {
      if (!grouped.has(e.date)) grouped.set(e.date, [])
      grouped.get(e.date)!.push(e)
    }

    for (const [date, list] of grouped) {
      if (!byDay.has(date)) continue
      const sorted = list.slice().sort((a, b) => a.time.localeCompare(b.time))
      const row = byDay.get(date)!
      for (const eq of EQUIPMENT) {
        const rows = sorted.map(e => ({
          totalizer: num(e.readings?.[eq]?.totalizer),
          type:      e.readings?.[eq]?.type ?? "",
        }))
        const { byType } = deltaSum(rows)
        for (const [k, v] of Object.entries(byType)) {
          if (PRODUCTS.includes(k as ProductKey)) {
            row[k as ProductKey] += v
            row.total += v
          }
        }
      }
    }

    return Array.from(byDay.entries()).map(([date, v]) => ({ date, ...v }))
  }, [inWindow, start, end])

  // Per-equipment daily series for sparklines + totals
  const perEquipment = useMemo(() => {
    const days = daysBetween(start, end)
    return EQUIPMENT.map(eq => {
      const series = days.map(d => {
        const list = inWindow.filter(e => e.date === d).sort((a, b) => a.time.localeCompare(b.time))
        const rows = list.map(e => ({
          totalizer: num(e.readings?.[eq]?.totalizer),
          type:      e.readings?.[eq]?.type ?? "",
        }))
        return { date: d, value: deltaSum(rows).total }
      })
      const total = series.reduce((s, p) => s + p.value, 0)
      const nonZero = series.filter(p => p.value > 0)
      const avg = nonZero.length > 0 ? total / nonZero.length : 0
      return { eq, series, total, avg }
    })
  }, [inWindow, start, end])

  const grand = daily.reduce((s, d) => s + d.total, 0)
  const activeDays = daily.filter(d => d.total > 0)
  const avgPerDay  = activeDays.length > 0 ? grand / activeDays.length : 0
  const best       = daily.reduce((b, d) => d.total > b.total ? d : b, { date: "", total: 0 })

  return (
    <Card>
      <Header
        kicker="PRODUCTION"
        title="Daily Output & Product Mix"
        sub="Tonnage derived from stock totalizer log (positive deltas between consecutive readings)."
      />

      {grand <= 0 ? (
        <Empty msg="No production recorded in this window."/>
      ) : (
        <div style={{ padding: "16px 22px 20px", display: "flex", flexDirection: "column", gap: 14 }}>

          {/* KPI strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            <Kpi label="Total Output"      value={grand.toFixed(0)}      unit="t" tone="primary"/>
            <Kpi label="Avg / Active Day"  value={avgPerDay.toFixed(1)}  unit="t"/>
            <Kpi label="Best Day"          value={best.total.toFixed(0)} unit="t" sub={best.date.slice(5)} tone="primary"/>
          </div>

          {/* Stacked-area daily output */}
          <Section title="Daily Output — by Product Type">
            <StackedArea
              data={daily}
              keys={[...PRODUCTS]}
              colors={PRODUCT_COLOR}
              avg={avgPerDay}
            />
            <Legend items={PRODUCTS.map(p => ({ label: p, color: PRODUCT_COLOR[p] }))}/>
          </Section>

          {/* Per-equipment sparklines */}
          <Section title="Per-Equipment Trend">
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {perEquipment.map(row => (
                <EquipmentRow key={row.eq}
                  name={EQUIPMENT_LABEL[row.eq]}
                  sub={EQUIPMENT_SUB[row.eq]}
                  series={row.series}
                  total={row.total}
                  avg={row.avg}
                  grand={grand}
                />
              ))}
            </div>
          </Section>
        </div>
      )}
    </Card>
  )
}

// ── Stacked area chart ───────────────────────────────────────────────

interface StackedDatum {
  date:  string
  total: number
  TBT:   number
  TBH:   number
  TBS:   number
  MIX:   number
}

function StackedArea({ data, keys, colors, avg }: {
  data: StackedDatum[]
  keys: ProductKey[]
  colors: Record<string, string>
  avg: number
}) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 580, H = 180
  const PAD_L = 36, PAD_R = 12, PAD_T = 10, PAD_B = 22
  const innerW = W - PAD_L - PAD_R
  const innerH = H - PAD_T - PAD_B

  const max = Math.max(1, ...data.map(d => d.total))
  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW
  const xAt   = (i: number) => PAD_L + (data.length > 1 ? i * stepX : innerW / 2)
  const yAt   = (v: number) => PAD_T + (1 - v / max) * innerH

  // Build stack: each layer's top-line as path
  const layers = keys.map(key => {
    const top: { x: number; y: number; v: number }[] = []
    const bot: { x: number; y: number }[] = []
    data.forEach((d, i) => {
      const idx = keys.indexOf(key)
      const above = keys.slice(0, idx + 1).reduce((s, k) => s + (d[k] ?? 0), 0)
      const below = keys.slice(0, idx    ).reduce((s, k) => s + (d[k] ?? 0), 0)
      top.push({ x: xAt(i), y: yAt(above), v: d[key] ?? 0 })
      bot.push({ x: xAt(i), y: yAt(below) })
    })
    const path =
      `M ${top[0].x.toFixed(1)} ${top[0].y.toFixed(1)} ` +
      top.slice(1).map(p => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + " " +
      bot.slice().reverse().map(p => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + " Z"
    return { key, path, color: colors[key] }
  })

  // Tick labels: pick first, mid, last
  const tickIdx = data.length <= 4
    ? data.map((_, i) => i)
    : [0, Math.floor(data.length / 3), Math.floor((2 * data.length) / 3), data.length - 1]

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
              {Math.round(max * t)}
            </text>
          </g>
        )
      })}

      {/* stacked areas */}
      {layers.map(L => (
        <path key={L.key} d={L.path} fill={L.color} opacity={0.85}/>
      ))}

      {/* average line */}
      {avg > 0 && (
        <g>
          <line
            x1={PAD_L} x2={PAD_L + innerW}
            y1={yAt(avg)} y2={yAt(avg)}
            stroke={A.ink} strokeDasharray="4 4" strokeWidth={1.2} opacity={0.55}
          />
          <text
            x={PAD_L + innerW - 4} y={yAt(avg) - 4}
            textAnchor="end" fontSize={9} fontWeight={800}
            fill={A.ink} fontFamily="'IBM Plex Mono', monospace"
          >
            avg {avg.toFixed(0)}t
          </text>
        </g>
      )}

      {/* hover marker */}
      {hover !== null && data[hover] && (
        <g>
          <line x1={xAt(hover)} x2={xAt(hover)} y1={PAD_T} y2={PAD_T + innerH} stroke={A.ink} strokeWidth={1} opacity={0.4}/>
          <circle cx={xAt(hover)} cy={yAt(data[hover].total)} r={3.5} fill={A.ink}/>
        </g>
      )}

      {/* invisible hit-cells */}
      {data.map((_, i) => {
        const cellW = stepX * 0.9
        return (
          <rect
            key={i}
            x={xAt(i) - cellW / 2}
            y={PAD_T}
            width={cellW}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        )
      })}

      {/* x ticks */}
      {tickIdx.map(i => (
        <text key={i}
          x={xAt(i)} y={H - 6}
          textAnchor="middle" fontSize={9} fontWeight={700}
          fill={A.inkDim} fontFamily="'IBM Plex Mono', monospace"
        >
          {data[i].date.slice(5)}
        </text>
      ))}

      {/* x baseline */}
      <line x1={PAD_L} x2={PAD_L + innerW} y1={PAD_T + innerH} y2={PAD_T + innerH} stroke={A.inkMuted} strokeWidth={1}/>

      {/* tooltip */}
      {hover !== null && data[hover] && (
        <g>
          {(() => {
            const d = data[hover]
            const tipX = Math.min(W - 130, Math.max(PAD_L, xAt(hover) + 8))
            const tipY = Math.max(PAD_T, yAt(d.total) - 56)
            return (
              <g transform={`translate(${tipX}, ${tipY})`}>
                <rect width={122} height={52} rx={5} fill={A.ink} opacity={0.92}/>
                <text x={8} y={14} fontSize={10} fontWeight={800} fill="#fff" fontFamily="'IBM Plex Mono', monospace">{d.date}</text>
                <text x={8} y={28} fontSize={11} fontWeight={900} fill="#fff" fontFamily="'IBM Plex Mono', monospace">{d.total.toFixed(1)}t</text>
                <text x={8} y={43} fontSize={9} fill="#cbd5d1" fontFamily="'IBM Plex Mono', monospace">
                  {PRODUCTS.filter(p => d[p] > 0).map(p => `${p} ${d[p].toFixed(0)}`).join("  ")}
                </text>
              </g>
            )
          })()}
        </g>
      )}
    </svg>
  )
}

// ── Per-equipment row with mini sparkline ────────────────────────────

function EquipmentRow({ name, sub, series, total, avg, grand }: {
  name: string; sub: string
  series: { date: string; value: number }[]
  total: number; avg: number; grand: number
}) {
  const share = grand > 0 ? (total / grand) * 100 : 0
  return (
    <div style={{
      display: "grid", gridTemplateColumns: "92px 1fr 70px 50px", gap: 10,
      alignItems: "center",
      padding: "6px 0",
    }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: A.ink, lineHeight: 1.1 }}>{name}</div>
        <div style={{ fontSize: 9.5, fontWeight: 600, color: A.inkDim, marginTop: 1 }}>{sub}</div>
      </div>
      <MiniLine series={series}/>
      <div style={{ textAlign: "right" }}>
        <div style={{
          fontSize: 13, fontWeight: 900, color: A.ink,
          fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "-0.01em",
        }}>
          {total.toFixed(0)}<span style={{ fontSize: 10, color: A.inkDim, marginLeft: 2, fontWeight: 700 }}>t</span>
        </div>
        <div style={{ fontSize: 9, fontWeight: 700, color: A.inkDim, fontFamily: "'IBM Plex Mono', monospace" }}>
          avg {avg.toFixed(0)}
        </div>
      </div>
      <div style={{
        textAlign: "right",
        fontSize: 11, fontWeight: 800, color: A.primary,
        fontFamily: "'IBM Plex Mono', monospace",
      }}>
        {share.toFixed(0)}%
      </div>
    </div>
  )
}

function MiniLine({ series }: { series: { date: string; value: number }[] }) {
  const W = 240, H = 30
  if (series.length === 0) return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}/>
  const max = Math.max(1, ...series.map(s => s.value))
  const step = series.length > 1 ? W / (series.length - 1) : W
  const xAt = (i: number) => series.length > 1 ? i * step : W / 2
  const yAt = (v: number) => H - 3 - (v / max) * (H - 8)
  const path = series.map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(i).toFixed(1)} ${yAt(p.value).toFixed(1)}`).join(" ")
  const area = `${path} L ${xAt(series.length - 1)} ${H} L ${xAt(0)} ${H} Z`
  return (
    <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ display: "block" }}>
      <path d={area} fill={A.primary} opacity={0.14}/>
      <path d={path} fill="none" stroke={A.primary} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round"/>
      {/* dot at latest non-zero point */}
      {(() => {
        const lastIdx = series.length - 1
        return <circle cx={xAt(lastIdx)} cy={yAt(series[lastIdx].value)} r={2.5} fill={A.primaryDeep}/>
      })()}
    </svg>
  )
}

// ── Internals ────────────────────────────────────────────────────────

function Kpi({ label, value, unit, sub, tone }: {
  label: string; value: string; unit: string; sub?: string; tone?: "primary"
}) {
  return (
    <div style={{
      background: A.surfaceLow, padding: "10px 12px", borderRadius: 8,
      borderLeft: `3px solid ${tone === "primary" ? A.primary : A.inkMuted}`,
    }}>
      <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.12em", color: A.inkDim, textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ marginTop: 4, display: "flex", alignItems: "baseline", gap: 4 }}>
        <span style={{
          fontSize: 19, fontWeight: 900,
          color: tone === "primary" ? A.primary : A.ink,
          fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "-0.02em", lineHeight: 1,
        }}>{value}</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: A.inkDim }}>{unit}</span>
      </div>
      {sub && <div style={{ marginTop: 2, fontSize: 10, color: A.inkDim, fontFamily: "'IBM Plex Mono', monospace" }}>{sub}</div>}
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

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 6 }}>
      {items.map(i => (
        <div key={i.label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 9, height: 9, borderRadius: 2, background: i.color }}/>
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
