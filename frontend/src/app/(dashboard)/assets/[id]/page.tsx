"use client"

import { use, useMemo } from "react"
import Link from "next/link"
import TopBar from "@/components/layout/TopBar"
import { useEquipmentHistory } from "@/lib/hooks/useAnalyticsExtras"
import {
  TELEMETRY_BY_TYPE,
  TYPE_LABEL,
  generateSensorSamples,
  pickAssetImage,
  resolveEquipmentType,
  severityColor,
  severityFor,
  type SensorDef,
} from "@/lib/assetTelemetry"

const C = {
  surface:           "#f8faf6",
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  outlineVar:        "#becabc",
  primary:           "#00612c",
  primaryFixed:      "#a7f3d0",
  tertiary:          "#45584b",
  error:             "#ba1a1a",
  warn:              "#f59e0b",
}

const REASON_COLOR: Record<string, string> = {
  BREAKDOWN:           "#ba1a1a",
  PLANNED_MAINTENANCE: "#0ea5e9",
  CHANGEOVER:          "#a855f7",
  QUALITY_ISSUE:       "#f59e0b",
  WAITING_MATERIAL:    "#14b8a6",
  WAITING_OPERATOR:    "#ec4899",
  NO_DEMAND:           "#6b7280",
  OTHER:               "#94a3b8",
}

const FIVE_YEARS_MS = 5 * 365 * 24 * 3_600_000

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit",
  })
}

function stats(samples: number[]) {
  if (samples.length === 0) return { min: 0, max: 0, avg: 0 }
  const min = Math.min(...samples)
  const max = Math.max(...samples)
  const avg = samples.reduce((s, v) => s + v, 0) / samples.length
  return { min, max, avg }
}

// ── TraceChart ───────────────────────────────────────────────────────
// Combines: header (current value + severity), full waveform, footer (min/avg/max).
// `accent` lets the same chart render in different palettes (green for vibration,
// amber for temperature) so the two traces read as one design family but distinct.

function TraceChart({
  sensor, samples, label, kicker, accent,
}: {
  sensor: SensorDef
  samples: number[]
  label: string
  kicker: string
  accent: string
}) {
  const current = samples[samples.length - 1] ?? sensor.base
  const sev = severityFor(sensor, current)
  const sevColor = severityColor(sev)
  const { min, max, avg } = stats(samples)
  const fmt = (v: number) => v.toFixed(sensor.axisMax >= 100 ? 0 : 2)

  // Waveform geometry
  const W = 1000, H = 240, PAD_L = 44, PAD_R = 14, PAD_TB = 16
  const min_v = sensor.axisMin, max_v = sensor.axisMax
  const range = max_v - min_v
  const innerW = W - PAD_L - PAD_R
  const innerH = H - PAD_TB * 2
  const yFor = (v: number) => PAD_TB + innerH - ((v - min_v) / range) * innerH
  const xFor = (i: number) => PAD_L + (samples.length > 1 ? (i / (samples.length - 1)) * innerW : innerW / 2)

  const path = samples.map((v, i) => `${i === 0 ? "M" : "L"}${xFor(i).toFixed(2)},${yFor(v).toFixed(2)}`).join(" ")
  const area = samples.length
    ? `${path} L${xFor(samples.length - 1).toFixed(2)},${H - PAD_TB} L${PAD_L},${H - PAD_TB} Z`
    : ""

  const warnY = yFor(sensor.warn)
  const critY = yFor(sensor.critical)
  const currentX = xFor(samples.length - 1)
  const currentY = yFor(current)

  const gridId   = `grid-${sensor.key}-${accent.slice(1)}`
  const fillId   = `fill-${sensor.key}-${accent.slice(1)}`
  const yTicks = [min_v, min_v + range * 0.5, max_v]

  return (
    <section style={{
      background: C.surfaceContLowest, borderRadius: 16,
      border: `1px solid rgba(190,202,188,0.25)`,
      overflow: "hidden",
    }}>
      {/* Header */}
      <header style={{
        padding: "18px 24px", borderBottom: "1px solid #edeeeb",
        display: "grid", gridTemplateColumns: "1fr auto", gap: 18, alignItems: "center",
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16, color: accent }}>{sensor.icon}</span>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.16em", color: accent, fontFamily: "monospace", textTransform: "uppercase" }}>
              {kicker}
            </span>
          </div>
          <h3 style={{ margin: "4px 0 0", fontSize: 19, fontWeight: 900, letterSpacing: "-0.02em" }}>
            {label} <span style={{ color: C.outline, fontWeight: 700, fontSize: 13 }}>({sensor.unit})</span>
          </h3>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {[
            { l: "MIN", v: min, c: C.onSurfaceVar },
            { l: "AVG", v: avg, c: C.onSurface },
            { l: "MAX", v: max, c: max >= sensor.warn ? C.warn : C.onSurface },
          ].map(s => (
            <div key={s.l} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.14em", color: C.outline }}>{s.l}</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: s.c, fontFamily: "monospace", fontVariantNumeric: "tabular-nums", marginTop: 1 }}>
                {fmt(s.v)}
              </div>
            </div>
          ))}
          <div style={{ width: 1, height: 36, background: "#edeeeb" }}/>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 9, fontWeight: 800, color: C.outline, letterSpacing: "0.14em" }}>CURRENT</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: sevColor, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
                {fmt(current)}<span style={{ fontSize: 12, fontWeight: 700, color: C.outline, marginLeft: 3 }}>{sensor.unit}</span>
              </div>
            </div>
            <span style={{
              fontSize: 9, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase",
              padding: "5px 10px", borderRadius: 999,
              background: `${sevColor}1f`, color: sevColor,
            }}>
              {sev === "ok" ? "Normal" : sev === "warn" ? "Watch" : "Alert"}
            </span>
          </div>
        </div>
      </header>

      {/* Waveform */}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: "100%", height: H, display: "block" }}>
        <defs>
          <pattern id={gridId} width="40" height="22" patternUnits="userSpaceOnUse" x={PAD_L}>
            <path d="M 40 0 L 0 0 0 22" fill="none" stroke="rgba(190,202,188,0.22)" strokeWidth="0.5"/>
          </pattern>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"  stopColor={accent} stopOpacity="0.22"/>
            <stop offset="100%" stopColor={accent} stopOpacity="0"/>
          </linearGradient>
        </defs>

        {/* Grid */}
        <rect x={PAD_L} y={PAD_TB} width={innerW} height={innerH} fill={`url(#${gridId})`}/>
        {/* Y axis ticks + labels */}
        {yTicks.map((t, i) => {
          const y = yFor(t)
          return (
            <g key={i}>
              <line x1={PAD_L} x2={W - PAD_R} y1={y} y2={y} stroke="rgba(190,202,188,0.28)" strokeWidth="0.4"/>
              <text x={PAD_L - 8} y={y + 3} textAnchor="end" fontSize="9" fontFamily="monospace" fill={C.outline}>
                {t.toFixed(sensor.axisMax >= 100 ? 0 : 1)}
              </text>
            </g>
          )
        })}

        {/* Thresholds */}
        <line x1={PAD_L} x2={W - PAD_R} y1={warnY} y2={warnY} stroke={C.warn} strokeWidth="0.8" strokeDasharray="4 4" opacity="0.75"/>
        <line x1={PAD_L} x2={W - PAD_R} y1={critY} y2={critY} stroke={C.error} strokeWidth="0.8" strokeDasharray="4 4" opacity="0.75"/>
        <text x={W - PAD_R - 6} y={warnY - 4} fontSize="9" fontFamily="monospace" fill={C.warn} textAnchor="end">
          WARN {fmt(sensor.warn)}{sensor.unit}
        </text>
        <text x={W - PAD_R - 6} y={critY - 4} fontSize="9" fontFamily="monospace" fill={C.error} textAnchor="end">
          ALARM {fmt(sensor.critical)}{sensor.unit}
        </text>

        {/* Waveform */}
        {samples.length > 0 && (
          <>
            <path d={area} fill={`url(#${fillId})`}/>
            <path d={path} fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            {/* current value marker */}
            <line x1={currentX} y1={PAD_TB} x2={currentX} y2={H - PAD_TB} stroke={sevColor} strokeWidth="0.6" strokeDasharray="2 3" opacity="0.5"/>
            <circle cx={currentX} cy={currentY} r="4" fill={sevColor}/>
            <circle cx={currentX} cy={currentY} r="8" fill="none" stroke={sevColor} strokeWidth="1" opacity="0.4"/>
          </>
        )}
      </svg>

      {/* Footer band */}
      <footer style={{
        padding: "10px 24px", borderTop: "1px solid #edeeeb",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        fontSize: 10, fontFamily: "monospace", color: C.outline, letterSpacing: "0.08em",
      }}>
        <span>{samples.length} SAMPLES · SIMULATED FEED</span>
        <span>
          <span style={{ color: C.primary, fontWeight: 700 }}>● NORMAL</span>
          {"  "}<span style={{ color: C.warn, fontWeight: 700 }}>● WARN ≥ {fmt(sensor.warn)}{sensor.unit}</span>
          {"  "}<span style={{ color: C.error, fontWeight: 700 }}>● ALARM ≥ {fmt(sensor.critical)}{sensor.unit}</span>
        </span>
      </footer>
    </section>
  )
}

// ── Reliability radar ────────────────────────────────────────────────

interface RadarAxis { label: string; value: number; raw: string }

function ReliabilityRadar({ axes }: { axes: RadarAxis[] }) {
  const SIZE = 320
  const CX = SIZE / 2, CY = SIZE / 2 - 10
  const R = 110
  const N = axes.length
  const angleFor = (i: number) => (i / N) * Math.PI * 2 - Math.PI / 2

  const polygonPoints = axes
    .map((a, i) => {
      const ang = angleFor(i)
      const dist = (Math.max(0, Math.min(100, a.value)) / 100) * R
      return `${(CX + dist * Math.cos(ang)).toFixed(2)},${(CY + dist * Math.sin(ang)).toFixed(2)}`
    })
    .join(" ")

  const rings = [0.25, 0.5, 0.75, 1].map(f => {
    const pts = Array.from({ length: N }, (_, i) => {
      const ang = angleFor(i)
      return `${(CX + R * f * Math.cos(ang)).toFixed(2)},${(CY + R * f * Math.sin(ang)).toFixed(2)}`
    }).join(" ")
    return { pts, f }
  })

  const score = Math.round(axes.reduce((s, a) => s + a.value, 0) / N)
  const scoreColor = score >= 80 ? C.primary : score >= 60 ? C.warn : C.error

  return (
    <div style={{ padding: "14px 22px 22px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" height={SIZE} style={{ maxWidth: SIZE }}>
        {rings.map((r, i) => (
          <polygon key={i} points={r.pts}
            fill={i === rings.length - 1 ? "rgba(190,202,188,0.06)" : "none"}
            stroke="rgba(190,202,188,0.4)" strokeWidth="0.8"
            strokeDasharray={i < rings.length - 1 ? "2 3" : undefined}
          />
        ))}
        {axes.map((_, i) => {
          const ang = angleFor(i)
          return (
            <line key={i} x1={CX} y1={CY}
              x2={CX + R * Math.cos(ang)} y2={CY + R * Math.sin(ang)}
              stroke="rgba(190,202,188,0.45)" strokeWidth="0.6"
            />
          )
        })}
        <polygon points={polygonPoints} fill={scoreColor} fillOpacity="0.18"
          stroke={scoreColor} strokeWidth="2" strokeLinejoin="round"
        />
        {axes.map((a, i) => {
          const ang = angleFor(i)
          const dist = (Math.max(0, Math.min(100, a.value)) / 100) * R
          return (
            <circle key={i} cx={CX + dist * Math.cos(ang)} cy={CY + dist * Math.sin(ang)} r="3.5" fill={scoreColor}/>
          )
        })}
        {axes.map((a, i) => {
          const ang = angleFor(i)
          const lx = CX + (R + 22) * Math.cos(ang)
          const ly = CY + (R + 22) * Math.sin(ang)
          return (
            <g key={i}>
              <text x={lx} y={ly - 5} textAnchor="middle" fontSize="10" fontWeight="800" fill={C.onSurfaceVar} style={{ letterSpacing: "0.1em" }}>
                {a.label.toUpperCase()}
              </text>
              <text x={lx} y={ly + 8} textAnchor="middle" fontSize="11" fontWeight="900" fill={C.onSurface} fontFamily="monospace">
                {a.raw}
              </text>
            </g>
          )
        })}
        <circle cx={CX} cy={CY} r="34" fill={C.surfaceContLowest}/>
        <text x={CX} y={CY - 2} textAnchor="middle" fontSize="22" fontWeight="900" fill={scoreColor}>{score}</text>
        <text x={CX} y={CY + 12} textAnchor="middle" fontSize="8" fontWeight="800" fill={C.outline} letterSpacing="0.14em">INDEX</text>
      </svg>
    </div>
  )
}

// ── Event timeline ───────────────────────────────────────────────────

function EventTimeline({ events }: { events: {
  id: number; from: string; to: string; reason: string | null; reasonLabel: string | null;
  timeUsage: string | null; durationHours: number
}[] }) {
  if (events.length === 0) {
    return (
      <div style={{ padding: 56, textAlign: "center", color: C.outline, fontSize: 13 }}>
        No completed events for this asset.
      </div>
    )
  }
  return (
    <div style={{ padding: "18px 22px 22px" }}>
      <ol style={{ listStyle: "none", padding: 0, margin: 0, position: "relative" }}>
        <div style={{ position: "absolute", left: 64, top: 0, bottom: 0, width: 2, background: C.surfaceContLow }}/>
        {events.map(ev => {
          const color = REASON_COLOR[ev.reason ?? "OTHER"] ?? "#94a3b8"
          return (
            <li key={ev.id} style={{ display: "grid", gridTemplateColumns: "60px 18px 1fr", gap: 12, padding: "10px 0", alignItems: "start" }}>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: C.onSurface, fontFamily: "monospace", fontVariantNumeric: "tabular-nums" }}>
                  {new Date(ev.from).toLocaleDateString(undefined, { month: "short", day: "2-digit" })}
                </div>
                <div style={{ fontSize: 9, fontWeight: 600, color: C.outline, fontFamily: "monospace", fontVariantNumeric: "tabular-nums" }}>
                  {new Date(ev.from).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <div style={{ position: "relative" }}>
                <span style={{
                  position: "absolute", left: 4, top: 4,
                  width: 10, height: 10, borderRadius: "50%",
                  background: color, boxShadow: `0 0 0 3px ${C.surfaceContLowest}, 0 0 0 4px ${color}40`,
                }}/>
              </div>
              <div style={{
                background: C.surfaceContLow, borderRadius: 8, padding: "10px 14px",
                borderLeft: `3px solid ${color}`,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: C.onSurface }}>
                    {ev.reasonLabel ?? "Event"}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: C.onSurfaceVar, fontFamily: "monospace", fontVariantNumeric: "tabular-nums" }}>
                    {ev.durationHours.toFixed(1)}h
                  </span>
                </div>
                <div style={{ display: "flex", gap: 12, marginTop: 4, fontSize: 11, color: C.outline }}>
                  <span>{ev.timeUsage ?? "—"}</span>
                  <span style={{ opacity: 0.5 }}>·</span>
                  <span>{formatDateTime(ev.from)} → {formatDateTime(ev.to)}</span>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────────────

export default function AssetHistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)

  const { start, end } = useMemo(() => {
    const now = new Date()
    return { start: new Date(now.getTime() - FIVE_YEARS_MS), end: now }
  }, [])

  const { data, isLoading, isError } = useEquipmentHistory(id, { start, end })

  const eq      = data?.equipment ?? null
  const kpis    = data?.kpis
  const events  = data?.recentEvents ?? []

  const eqType  = useMemo(() => resolveEquipmentType(eq?.name ?? ""), [eq])
  const sensors = TELEMETRY_BY_TYPE[eqType] ?? TELEMETRY_BY_TYPE.generic
  const vibrationSensor   = sensors.find(s => s.key === "vibration") ?? sensors[0]
  const temperatureSensor = sensors.find(s => s.key === "temperature") ?? sensors[1]

  const vibrationSamples   = useMemo(() => generateSensorSamples(id, vibrationSensor,   240), [id, vibrationSensor])
  const temperatureSamples = useMemo(() => generateSensorSamples(id, temperatureSensor, 240), [id, temperatureSensor])

  const headerStatus = useMemo(() => {
    if (!kpis) return { label: "Unknown", color: "rgba(255,255,255,0.6)" }
    if (kpis.breakdownCount > 0) return { label: "Critical",    color: "#ff7a7a" }
    if (kpis.availability < 95)  return { label: "Attention",   color: "#fbbf24" }
    if (kpis.eventCount === 0)   return { label: "No History",  color: "rgba(255,255,255,0.7)" }
    return { label: "Operational", color: C.primaryFixed }
  }, [kpis])

  const radarAxes: RadarAxis[] = useMemo(() => {
    if (!kpis) return []
    const mtbfNorm = kpis.mtbf !== null ? Math.min(100, (kpis.mtbf / 168) * 100) : 100
    const mttrNorm = kpis.mttr !== null ? Math.max(0, 100 - kpis.mttr * 12) : 100
    const stabNorm = Math.max(0, 100 - kpis.breakdownCount * 12)
    const utilNorm = Math.max(0, 100 - Math.min(100, kpis.eventCount * 4))
    return [
      { label: "Availability", value: kpis.availability, raw: `${kpis.availability.toFixed(0)}%` },
      { label: "MTBF",         value: mtbfNorm,          raw: kpis.mtbf !== null ? `${kpis.mtbf.toFixed(0)}h` : "—" },
      { label: "Repair Speed", value: mttrNorm,          raw: kpis.mttr !== null ? `${kpis.mttr.toFixed(1)}h` : "—" },
      { label: "Stability",    value: stabNorm,          raw: `${kpis.breakdownCount} brk` },
      { label: "Utilisation",  value: utilNorm,          raw: `${kpis.eventCount} evt` },
    ]
  }, [kpis])

  const heroImage = pickAssetImage(eq?.name ?? "")

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface, color: C.onSurface }}>
        <TopBar title="Asset History"/>

        <main style={{ padding: "28px 48px 64px", display: "flex", flexDirection: "column", gap: 22 }}>

          <Link href="/assets" style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            fontSize: 11, fontWeight: 700, color: C.onSurfaceVar,
            textTransform: "uppercase", letterSpacing: "0.14em", textDecoration: "none",
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>chevron_left</span>
            Asset Registry
          </Link>

          {/* ── HERO ── */}
          <section style={{
            position: "relative", borderRadius: 22, overflow: "hidden",
            minHeight: 280, color: "#fff",
            backgroundImage: `linear-gradient(115deg, rgba(10,16,12,0.92) 0%, rgba(10,16,12,0.65) 45%, rgba(10,16,12,0.30) 100%), url("${heroImage}")`,
            backgroundSize: "cover", backgroundPosition: "center",
            boxShadow: "0 24px 48px -16px rgba(10,16,12,0.30)",
          }}>
            <div style={{
              position: "absolute", inset: 0,
              backgroundImage: "radial-gradient(circle at 25% 35%, rgba(167,243,208,0.18) 0%, transparent 45%)",
            }}/>
            <div style={{
              position: "relative", display: "grid", gridTemplateColumns: "1fr auto",
              gap: 24, padding: "36px 40px", alignItems: "end", minHeight: 280,
            }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{
                    fontSize: 10, fontWeight: 800, fontFamily: "monospace",
                    background: "rgba(255,255,255,0.14)", color: "#fff",
                    padding: "4px 10px", borderRadius: 4, letterSpacing: "0.12em",
                    backdropFilter: "blur(8px)",
                  }}>EQ-{String(id).padStart(4, "0")}</span>
                  <span style={{
                    fontSize: 10, fontWeight: 800, color: headerStatus.color,
                    background: "rgba(255,255,255,0.12)", padding: "4px 12px", borderRadius: 999,
                    textTransform: "uppercase", letterSpacing: "0.14em",
                    backdropFilter: "blur(8px)",
                  }}>{headerStatus.label}</span>
                  <span style={{
                    fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.75)",
                    letterSpacing: "0.14em", textTransform: "uppercase",
                  }}>
                    {TYPE_LABEL[eqType]} · {eq?.areaName ?? "—"}
                  </span>
                </div>
                <h1 style={{
                  margin: "16px 0 0", fontSize: 48, fontWeight: 900, letterSpacing: "-0.04em", lineHeight: 1.02,
                  textShadow: "0 4px 24px rgba(0,0,0,0.4)",
                }}>
                  {eq ? eq.name.replace(/\b\w/g, c => c.toUpperCase()) : isLoading ? "Loading…" : "Asset not found"}
                </h1>
                {kpis && (
                  <div style={{ display: "flex", gap: 28, marginTop: 22 }}>
                    {[
                      { label: "Availability", value: `${kpis.availability.toFixed(1)}%`,         color: "#fff" },
                      { label: "Downtime",     value: `${kpis.downtimeHours.toFixed(1)}h`,        color: "#fff" },
                      { label: "Breakdowns",   value: String(kpis.breakdownCount),                color: kpis.breakdownCount > 0 ? "#ff7a7a" : "#fff" },
                      { label: "Events",       value: String(kpis.eventCount),                    color: "#fff" },
                    ].map(s => (
                      <div key={s.label}>
                        <div style={{ fontSize: 9, fontWeight: 800, color: "rgba(255,255,255,0.65)", letterSpacing: "0.16em", textTransform: "uppercase" }}>
                          {s.label}
                        </div>
                        <div style={{ fontSize: 26, fontWeight: 900, color: s.color, letterSpacing: "-0.04em", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
                          {s.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {kpis && (
                <div style={{
                  background: "rgba(255,255,255,0.08)", borderRadius: 16, padding: "18px 22px",
                  border: "1px solid rgba(255,255,255,0.16)", backdropFilter: "blur(14px)",
                  textAlign: "center", minWidth: 180,
                }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "rgba(255,255,255,0.7)", letterSpacing: "0.18em" }}>RELIABILITY</div>
                  <div style={{
                    fontSize: 56, fontWeight: 900,
                    color: kpis.availability >= 95 ? C.primaryFixed : kpis.availability >= 80 ? "#fbbf24" : "#ff7a7a",
                    letterSpacing: "-0.06em", lineHeight: 1, marginTop: 8, fontVariantNumeric: "tabular-nums",
                  }}>
                    {kpis.availability.toFixed(0)}<span style={{ fontSize: 20 }}>%</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-around", marginTop: 14, gap: 14 }}>
                    <div>
                      <div style={{ fontSize: 9, fontWeight: 800, color: "rgba(255,255,255,0.65)", letterSpacing: "0.12em" }}>MTBF</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: "#fff", marginTop: 2, fontVariantNumeric: "tabular-nums" }}>
                        {kpis.mtbf !== null ? `${kpis.mtbf.toFixed(0)}h` : "—"}
                      </div>
                    </div>
                    <div style={{ width: 1, background: "rgba(255,255,255,0.2)" }}/>
                    <div>
                      <div style={{ fontSize: 9, fontWeight: 800, color: "rgba(255,255,255,0.65)", letterSpacing: "0.12em" }}>MTTR</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: "#fff", marginTop: 2, fontVariantNumeric: "tabular-nums" }}>
                        {kpis.mttr !== null ? `${kpis.mttr.toFixed(1)}h` : "—"}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {isLoading && (
            <div style={{ padding: 24, background: C.surfaceContLowest, borderRadius: 12, color: C.outline, fontSize: 13 }}>
              Loading equipment history…
            </div>
          )}
          {isError && (
            <div style={{ padding: 24, background: "#fee2e2", borderRadius: 12, color: "#991b1b", fontSize: 13 }}>
              Failed to load equipment history.
            </div>
          )}

          {/* ── Vibration trace ── */}
          <TraceChart
            sensor={vibrationSensor}
            samples={vibrationSamples}
            label={vibrationSensor.label}
            kicker={`VIBRATION TRACE · ${TYPE_LABEL[eqType]?.toUpperCase()}`}
            accent={C.primary}
          />

          {/* ── Temperature trace ── */}
          <TraceChart
            sensor={temperatureSensor}
            samples={temperatureSamples}
            label={temperatureSensor.label}
            kicker={`PROCESS TEMPERATURE · ${TYPE_LABEL[eqType]?.toUpperCase()}`}
            accent="#d97706"
          />

          {/* ── Reliability radar ── */}
          <section style={{ background: C.surfaceContLowest, borderRadius: 16, border: "1px solid rgba(190,202,188,0.25)", overflow: "hidden" }}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid #edeeeb" }}>
              <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.16em", color: C.primary, fontFamily: "monospace" }}>RELIABILITY PROFILE</div>
              <h3 style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>5-Axis Health Index</h3>
            </div>
            {radarAxes.length > 0 && <ReliabilityRadar axes={radarAxes}/>}
          </section>

          {/* ── Event journal ── */}
          <section style={{ background: C.surfaceContLowest, borderRadius: 16, border: "1px solid rgba(190,202,188,0.25)", overflow: "hidden" }}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid #edeeeb", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.16em", color: C.primary, fontFamily: "monospace" }}>EVENT JOURNAL</div>
                <h3 style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>Latest Incidents</h3>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: C.outline, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                {events.length} entries
              </span>
            </div>
            <EventTimeline events={events}/>
          </section>
        </main>
      </div>

      <style>{`
        .material-symbols-outlined {
          font-family: 'Material Symbols Outlined'; font-weight: normal;
          font-style: normal; line-height: 1; letter-spacing: normal;
          text-transform: none; display: inline-block; white-space: nowrap;
          word-wrap: normal; direction: ltr; -webkit-font-smoothing: antialiased;
        }
      `}</style>
    </>
  )
}
