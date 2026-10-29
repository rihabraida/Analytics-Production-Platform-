"use client"

import { A } from "./palette"

interface Props {
  value:           number              // 0..100
  target?:         number              // target line, default 95
  calendarHours:   number
  downtimeHours:   number
  operatingHours:  number
}

const SIZE        = 240
const CX          = SIZE / 2
const CY          = SIZE / 2
const R_TRACK     = 86
const ARC_WIDTH   = 14
const START_ANGLE = 135
const SWEEP       = 270

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg - 90) * (Math.PI / 180)
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function arcPath(cx: number, cy: number, r: number, fromDeg: number, toDeg: number) {
  const start = polar(cx, cy, r, toDeg)
  const end   = polar(cx, cy, r, fromDeg)
  const large = toDeg - fromDeg <= 180 ? "0" : "1"
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`
}

function statusColor(v: number, target: number) {
  if (v >= target)      return A.primary
  if (v >= target - 10) return A.warn
  return A.error
}

function statusLabel(v: number, target: number) {
  if (v >= target)      return "On Target"
  if (v >= target - 10) return "Below Target"
  return "Critical"
}

export default function AvailabilityGauge({
  value, target = 95, calendarHours, downtimeHours, operatingHours,
}: Props) {
  const v             = Math.max(0, Math.min(100, value))
  const color         = statusColor(v, target)
  const fillEndAngle  = START_ANGLE + (v / 100) * SWEEP
  const targetAngle   = START_ANGLE + (target / 100) * SWEEP

  const tgtTickInner = polar(CX, CY, R_TRACK + ARC_WIDTH / 2 + 2, targetAngle)
  const tgtTickOuter = polar(CX, CY, R_TRACK + ARC_WIDTH / 2 + 9, targetAngle)
  const tgtLabel     = polar(CX, CY, R_TRACK + ARC_WIDTH / 2 + 20, targetAngle)

  return (
    <div style={{
      background: A.card,
      borderRadius: 14,
      padding: "20px 24px",
      border: `1px solid ${A.border}`,
      display: "grid",
      gridTemplateColumns: `${SIZE}px 1fr`,
      gap: 24,
      alignItems: "center",
      overflow: "hidden",
    }}>
      {/* ── Gauge ── */}
      <div style={{ width: SIZE, height: SIZE, flexShrink: 0 }}>
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ display: "block", overflow: "visible" }}>
          <defs>
            <linearGradient id="avail-fill" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%"   stopColor={color} stopOpacity={0.7}/>
              <stop offset="100%" stopColor={color} stopOpacity={1}/>
            </linearGradient>
          </defs>

          {/* Track */}
          <path
            d={arcPath(CX, CY, R_TRACK, START_ANGLE, START_ANGLE + SWEEP)}
            fill="none" stroke={A.surfaceMid} strokeWidth={ARC_WIDTH} strokeLinecap="round"
          />

          {/* Filled arc */}
          {v > 0 && (
            <path
              d={arcPath(CX, CY, R_TRACK, START_ANGLE, fillEndAngle)}
              fill="none" stroke="url(#avail-fill)" strokeWidth={ARC_WIDTH} strokeLinecap="round"
            />
          )}

          {/* Target tick */}
          <line
            x1={tgtTickInner.x} y1={tgtTickInner.y}
            x2={tgtTickOuter.x} y2={tgtTickOuter.y}
            stroke={A.ink} strokeWidth={2} strokeLinecap="round"
          />
          <text
            x={tgtLabel.x} y={tgtLabel.y + 3}
            textAnchor="middle"
            fontSize={8.5} fontWeight={800}
            fill={A.ink}
            fontFamily="'IBM Plex Mono', monospace"
            letterSpacing="0.08em"
          >
            TGT {target}
          </text>

          {/* AVAILABILITY label */}
          <text
            x={CX} y={CY - 36}
            textAnchor="middle"
            fontSize={9} fontWeight={800}
            fill={A.inkDim}
            fontFamily="'IBM Plex Mono', monospace"
            letterSpacing="0.22em"
          >
            AVAILABILITY
          </text>

          {/* Center value */}
          <text
            x={CX} y={CY + 12}
            textAnchor="middle"
            fontSize={48} fontWeight={900}
            fill={A.ink}
            fontFamily="'Plus Jakarta Sans', sans-serif"
            letterSpacing="-0.05em"
          >
            {v.toFixed(1)}
            <tspan fontSize={18} fontWeight={700} fill={A.inkDim} dx={5} letterSpacing="0">%</tspan>
          </text>

          {/* Status pill */}
          <g transform={`translate(${CX}, ${CY + 30})`}>
            <rect x={-54} y={0} width={108} height={20} rx={10} fill={color} opacity={0.14}/>
            <text
              x={0} y={14}
              textAnchor="middle"
              fontSize={9.5} fontWeight={800}
              fill={color}
              fontFamily="'Plus Jakarta Sans', sans-serif"
              letterSpacing="0.16em"
            >
              {statusLabel(v, target).toUpperCase()}
            </text>
          </g>
        </svg>
      </div>

      {/* ── Right column ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
        <div>
          <div style={{
            fontSize: 10, fontWeight: 800, letterSpacing: "0.16em",
            color: A.primary, fontFamily: "'IBM Plex Mono', monospace",
          }}>
            OVERALL EQUIPMENT EFFECTIVENESS
          </div>
          <h2 style={{ margin: "4px 0 0", fontSize: 20, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.15, color: A.ink }}>
            OEE — Availability Based
          </h2>
          <p style={{ margin: "6px 0 0", fontSize: 12, color: A.inkDim, lineHeight: 1.5, maxWidth: 420 }}>
            Performance and quality dimensions report at 100% until measured. Result equals the time-availability rate.
          </p>
        </div>

        <div style={{
          display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14,
          paddingTop: 12, borderTop: `1px solid ${A.hairline}`,
        }}>
          <Stat label="Calendar"  value={calendarHours}  unit="h"/>
          <Stat label="Operating" value={operatingHours} unit="h" tone="positive"/>
          <Stat label="Downtime"  value={downtimeHours}  unit="h" tone="negative"/>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, unit, tone }: {
  label: string; value: number; unit: string;
  tone?: "positive" | "negative"
}) {
  const color = tone === "positive" ? A.primary : tone === "negative" ? A.error : A.ink
  return (
    <div>
      <div style={{
        fontSize: 9, fontWeight: 800, letterSpacing: "0.14em",
        color: A.inkDim, textTransform: "uppercase",
      }}>{label}</div>
      <div style={{
        marginTop: 3, fontSize: 22, fontWeight: 800,
        color, letterSpacing: "-0.02em",
        fontFamily: "'IBM Plex Mono', monospace", lineHeight: 1.1,
      }}>
        {value.toFixed(1)}
        <span style={{ fontSize: 11, color: A.inkDim, marginLeft: 4, fontWeight: 600 }}>{unit}</span>
      </div>
    </div>
  )
}
