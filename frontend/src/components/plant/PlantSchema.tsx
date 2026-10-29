"use client"

import { useState } from "react"
import type { Connection, InstrumentKind, StreamType } from "./layouts"

export type EquipmentStatus = "running" | "stopped" | "maintenance" | "idle"

export const INSTRUMENT_META: Record<InstrumentKind, { letter: string; color: string; title: string }> = {
  particle:  { letter: "P", color: "#2563eb", title: "Particle Size Analyzer" },
  bpl:       { letter: "B", color: "#7c3aed", title: "BPL Analyzer"           },
  flow:      { letter: "F", color: "#0891b2", title: "Flow Measurement"       },
  density:   { letter: "D", color: "#059669", title: "Density Measurement"    },
  turbidity: { letter: "T", color: "#d97706", title: "Turbidity Analyzer"     },
  humidity:  { letter: "H", color: "#dc2626", title: "Humidity Analyzer"      },
  sampler:   { letter: "S", color: "#475569", title: "Sampling Device"        },
}

export const STREAM_META: Record<StreamType, { color: string; label: string }> = {
  slurry:      { color: "#d97706", label: "Slurry"       },
  water:       { color: "#0891b2", label: "Water"        },
  reagent:     { color: "#7c3aed", label: "Reagent"      },
  concentrate: { color: "#059669", label: "Concentrate"  },
  tailings:    { color: "#475569", label: "Tailings"     },
  filtrate:    { color: "#0ea5e9", label: "Filtrate"     },
  feed:        { color: "#92400e", label: "Solids / Feed"},
  process:     { color: "#94a3b8", label: "Process"      },
}

const STREAM_TYPES: StreamType[] = ["slurry","water","reagent","concentrate","tailings","filtrate","feed","process"]

const DEFAULT_OFFSETS: Record<number, number[]> = {
  1: [0.5],
  2: [0.35, 0.65],
  3: [0.28, 0.5, 0.72],
  4: [0.22, 0.4, 0.6, 0.78],
}

interface Pt   { x: number; y: number }
interface Rect { x: number; y: number; w: number; h: number }

function pointAlongPolyline(pts: Pt[], t: number): Pt {
  if (pts.length < 2) return pts[0]
  const lengths = pts.slice(0, -1).map((p, i) => Math.hypot(pts[i + 1].x - p.x, pts[i + 1].y - p.y))
  const total = lengths.reduce((s, l) => s + l, 0)
  if (total === 0) return pts[0]
  let target = total * Math.max(0, Math.min(1, t))
  for (let i = 0; i < lengths.length; i++) {
    if (target <= lengths[i] || i === lengths.length - 1) {
      const f = lengths[i] === 0 ? 0 : target / lengths[i]
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f }
    }
    target -= lengths[i]
  }
  return pts[pts.length - 1]
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return !(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y)
}

function pointInPaddedRect(p: Pt, r: Rect, pad: number): boolean {
  return p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad
}

function bestChipPoint(pts: Pt[], equipment: Rect[], chipW: number, chipH: number): Pt | null {
  // Sample a few points per segment so a long segment offers multiple candidates
  const candidates: { pt: Pt; len: number }[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    if (len < chipW + 6) continue
    const samples = len > chipW * 3 ? [0.35, 0.5, 0.65] : [0.5]
    for (const t of samples) {
      candidates.push({ pt: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, len })
    }
  }
  if (candidates.length === 0) return null
  const fits = (pt: Pt) => {
    const rect = { x: pt.x - chipW / 2 - 2, y: pt.y - chipH / 2 - 2, w: chipW + 4, h: chipH + 4 }
    return !equipment.some(e => rectsOverlap(rect, e))
  }
  candidates.sort((x, y) => y.len - x.len)
  for (const c of candidates) if (fits(c.pt)) return c.pt
  return null
}

function clearBadgePoint(pts: Pt[], equipment: Rect[], targetT: number, badgeR: number): Pt | null {
  const tries = [targetT, targetT - 0.06, targetT + 0.06, targetT - 0.12, targetT + 0.12, 0.45, 0.55, 0.5, 0.3, 0.7]
  for (const t of tries) {
    const tt = Math.max(0.12, Math.min(0.88, t))
    const p = pointAlongPolyline(pts, tt)
    if (!equipment.some(e => pointInPaddedRect(p, e, badgeR + 2))) return p
  }
  return null
}

export interface EquipmentNode {
  id:     string
  tag:    string
  label:  string
  type:   "feed" | "screen" | "hydrosizer" | "cyclone" | "conditioner" | "flotation" | "thickener" | "output" | "attritor" | "pump" | "tank" | "filter"
  status: EquipmentStatus
  x:      number
  y:      number
  w:      number
  h:      number
}

const STATUS_FILL: Record<EquipmentStatus, string> = {
  running:     "#16a34a",
  stopped:     "#dc2626",
  maintenance: "#f59e0b",
  idle:        "#16a34a",
}

const STATUS_STROKE: Record<EquipmentStatus, string> = {
  running:     "#14532d",
  stopped:     "#991b1b",
  maintenance: "#b45309",
  idle:        "#14532d",
}

interface PlantSchemaProps {
  equipment:         EquipmentNode[]
  connections:       Connection[]
  viewBox:           [number, number]
  onEquipmentClick?: (eq: EquipmentNode) => void
}

export default function PlantSchema({ equipment, connections, viewBox, onEquipmentClick }: PlantSchemaProps) {
  const [hovered, setHovered] = useState<string | null>(null)
  const lookup = (id: string) => equipment.find(e => e.id === id)

  const renderConnection = (c: Connection, key: string) => {
    const a = lookup(c.from), b = lookup(c.to)
    if (!a || !b) return null
    const fromSide = c.fromSide ?? "right"
    const toSide   = c.toSide   ?? "left"

    const start = fromSide === "right"
      ? { x: a.x + a.w, y: a.y + a.h / 2 }
      : { x: a.x + a.w / 2, y: a.y + a.h }
    const end = toSide === "left"
      ? { x: b.x, y: b.y + b.h / 2 }
      : { x: b.x + b.w / 2, y: b.y }

    const pts: Pt[] = c.via
      ? [start, { x: c.via.x, y: start.y }, { x: c.via.x, y: c.via.y }, end]
      : [start, { x: (start.x + end.x) / 2, y: start.y }, { x: (start.x + end.x) / 2, y: end.y }, end]

    const pointsStr = pts.map(p => `${p.x},${p.y}`).join(" ")
    const stream = c.streamType ?? "process"
    const streamColor = STREAM_META[stream].color

    // For annotation overlap checks we extend each equipment box downward by 32px to cover the tag/label text below it.
    const obstacles: Rect[] = equipment.map(e => ({ x: e.x, y: e.y, w: e.w, h: e.h + 32 }))

    const charW = 5.5
    const chipH = 13
    const chipW = c.pipeSize ? c.pipeSize.length * charW + 8 : 0
    const chipPt = c.pipeSize ? bestChipPoint(pts, obstacles, chipW, chipH) : null

    const instruments = c.instruments ?? []
    const offsets = instruments.map((it, i) =>
      it.offset ?? (DEFAULT_OFFSETS[instruments.length] ?? DEFAULT_OFFSETS[4])[i] ?? 0.5
    )
    const badgeR = 7

    const labelText = c.label
    const labelW = labelText ? labelText.length * 5.4 + 8 : 0
    const labelH = 12
    const labelPt = labelText ? bestChipPoint(pts, obstacles, labelW, labelH) : null

    return (
      <g key={key}>
        <polyline
          points={pointsStr}
          fill="none"
          stroke={streamColor}
          strokeWidth={2}
          strokeOpacity={0.85}
          markerEnd={`url(#arrow-${stream})`}
        />

        {chipPt && c.pipeSize && (
          <g transform={`translate(${chipPt.x - chipW / 2}, ${chipPt.y - chipH / 2})`}>
            <rect width={chipW} height={chipH} rx={2.5} fill="#fff" stroke="#94a3b8" strokeWidth={1}/>
            <text x={chipW / 2} y={chipH / 2 + 3} textAnchor="middle" fontFamily="monospace" fontSize={8} fontWeight={700} fill="#475569">
              {c.pipeSize}
            </text>
          </g>
        )}

        {labelPt && labelText && (
          <g transform={`translate(${labelPt.x - labelW / 2}, ${labelPt.y - labelH / 2})`}>
            <rect width={labelW} height={labelH} rx={2} fill={streamColor} stroke="#fff" strokeWidth={1}/>
            <text x={labelW / 2} y={labelH / 2 + 3} textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif" fontSize={8} fontWeight={800} fill="#fff" letterSpacing="0.05em">
              {labelText}
            </text>
          </g>
        )}

        {instruments.map((it, i) => {
          const meta = INSTRUMENT_META[it.kind]
          const p = clearBadgePoint(pts, obstacles, offsets[i], badgeR)
          if (!p) return null
          return (
            <g key={`inst-${i}`} transform={`translate(${p.x}, ${p.y})`}>
              <title>{meta.title}</title>
              <circle r={badgeR} fill={meta.color} stroke="#fff" strokeWidth={1.5}/>
              <text textAnchor="middle" y={2.8} fontSize={8.5} fontWeight={900} fill="#fff" fontFamily="'Plus Jakarta Sans', sans-serif">
                {meta.letter}
              </text>
            </g>
          )
        })}
      </g>
    )
  }

  return (
    <div style={{ width: "100%", overflow: "auto", background: "#f8faf6", borderRadius: 14, border: "1px solid rgba(190,202,188,0.18)" }}>
      <svg viewBox={`0 0 ${viewBox[0]} ${viewBox[1]}`} style={{ width: "100%", minWidth: 700, height: "auto", display: "block" }}>
        <defs>
          {STREAM_TYPES.map(s => (
            <marker key={s} id={`arrow-${s}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill={STREAM_META[s].color}/>
            </marker>
          ))}
          <style>{`
            @keyframes plantPulse { 0%,100% { opacity: 1 } 50% { opacity: 0.55 } }
            .pulse { animation: plantPulse 1.2s ease-in-out infinite; }
          `}</style>
        </defs>

        {connections.map((c, i) => renderConnection(c, `c-${i}`))}

        {equipment.map(eq => {
          const fill   = STATUS_FILL[eq.status]
          const stroke = STATUS_STROKE[eq.status]
          const isAlert = eq.status === "stopped" || eq.status === "maintenance"
          return (
            <g
              key={eq.id}
              id={`eq-${eq.tag}`}
              transform={`translate(${eq.x}, ${eq.y})`}
              style={{ cursor: "pointer" }}
              onClick={() => onEquipmentClick?.(eq)}
              onMouseEnter={() => setHovered(eq.id)}
              onMouseLeave={() => setHovered(null)}
            >
              <EquipmentShape eq={eq} fill={fill} stroke={stroke} hovered={hovered === eq.id} />
              <text x={eq.w / 2} y={eq.h + 16} textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif" fontSize={11} fontWeight={700} fill="#191c1a" stroke="#f8faf6" strokeWidth={3} paintOrder="stroke">{eq.tag}</text>
              <text x={eq.w / 2} y={eq.h + 30} textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif" fontSize={9}  fill="#6f7a6e" stroke="#f8faf6" strokeWidth={3} paintOrder="stroke">{eq.label}</text>
              {isAlert && (
                <g className="pulse" transform={`translate(${eq.w - 14}, -10)`}>
                  <circle r={9} fill={fill} stroke="#fff" strokeWidth={2}/>
                  <text textAnchor="middle" y={3.5} fontSize={11} fontWeight={900} fill="#fff">!</text>
                </g>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function EquipmentShape({ eq, fill, stroke, hovered }: { eq: EquipmentNode; fill: string; stroke: string; hovered: boolean }) {
  const sw = hovered ? 3 : 2
  const opacity = hovered ? 1 : 0.92

  switch (eq.type) {
    case "feed":
      return <polygon points={`0,0 ${eq.w},0 ${eq.w - 18},${eq.h} 18,${eq.h}`} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
    case "screen":
      return (
        <g>
          <rect width={eq.w} height={eq.h} rx={6} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
          {[0.3, 0.5, 0.7].map(p => (
            <line key={p} x1={6} x2={eq.w - 6} y1={eq.h * p} y2={eq.h * p} stroke="#fff" strokeOpacity={0.5} strokeWidth={1}/>
          ))}
        </g>
      )
    case "hydrosizer":
      return <ellipse cx={eq.w / 2} cy={eq.h / 2} rx={eq.w / 2} ry={eq.h / 2} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
    case "cyclone":
      return (
        <g>
          {[0, 1, 2].map(i => (
            <polygon key={i} points={`${10 + i * 32},6 ${30 + i * 32},6 ${22 + i * 32},${eq.h - 6}`} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
          ))}
        </g>
      )
    case "conditioner":
      return <rect width={eq.w} height={eq.h} rx={eq.w / 4} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
    case "flotation":
      return (
        <g>
          <rect width={eq.w} height={eq.h} rx={4} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
          {[0.33, 0.66].map(p => (
            <line key={p} x1={0} x2={eq.w} y1={eq.h * p} y2={eq.h * p} stroke="#fff" strokeOpacity={0.4} strokeWidth={1}/>
          ))}
          <circle cx={eq.w / 2} cy={eq.h * 0.166} r={4} fill="#fff" opacity={0.7}/>
          <circle cx={eq.w / 2} cy={eq.h * 0.5}   r={4} fill="#fff" opacity={0.7}/>
          <circle cx={eq.w / 2} cy={eq.h * 0.833} r={4} fill="#fff" opacity={0.7}/>
        </g>
      )
    case "thickener":
      return <polygon points={`0,0 ${eq.w},0 ${eq.w - 16},${eq.h} 16,${eq.h}`} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
    case "output":
      return <rect width={eq.w} height={eq.h} rx={3} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity} strokeDasharray="4 3"/>
    case "attritor":
      return (
        <g>
          <ellipse cx={eq.w / 2} cy={eq.h / 2} rx={eq.w / 2} ry={eq.h / 2} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
          <line x1={eq.w * 0.25} y1={eq.h * 0.28} x2={eq.w * 0.75} y2={eq.h * 0.72} stroke="#fff" strokeOpacity={0.55} strokeWidth={1.5}/>
          <line x1={eq.w * 0.75} y1={eq.h * 0.28} x2={eq.w * 0.25} y2={eq.h * 0.72} stroke="#fff" strokeOpacity={0.55} strokeWidth={1.5}/>
          <circle cx={eq.w / 2} cy={eq.h / 2} r={Math.min(eq.w, eq.h) * 0.08} fill="#fff" opacity={0.7}/>
        </g>
      )
    case "pump":
      return (
        <g>
          <circle cx={eq.w / 2} cy={eq.h / 2} r={Math.min(eq.w, eq.h) / 2 - 1} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
          <polygon points={`${eq.w * 0.36},${eq.h * 0.3} ${eq.w * 0.7},${eq.h * 0.5} ${eq.w * 0.36},${eq.h * 0.7}`} fill="#fff" opacity={0.85}/>
        </g>
      )
    case "tank":
      return (
        <g>
          <rect x={0} y={eq.h * 0.08} width={eq.w} height={eq.h * 0.84} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
          <ellipse cx={eq.w / 2} cy={eq.h * 0.08} rx={eq.w / 2} ry={eq.h * 0.08} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
          <ellipse cx={eq.w / 2} cy={eq.h * 0.92} rx={eq.w / 2} ry={eq.h * 0.08} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
          <line x1={eq.w * 0.15} x2={eq.w * 0.85} y1={eq.h * 0.5} y2={eq.h * 0.5} stroke="#fff" strokeOpacity={0.4} strokeWidth={1}/>
        </g>
      )
    case "filter":
      return (
        <g>
          <rect width={eq.w} height={eq.h} rx={4} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity}/>
          {[0.2, 0.4, 0.6, 0.8].map(p => (
            <line key={p} x1={6} x2={eq.w - 6} y1={eq.h * p - 5} y2={eq.h * p + 5} stroke="#fff" strokeOpacity={0.55} strokeWidth={1.2}/>
          ))}
          <circle cx={eq.w * 0.15} cy={eq.h / 2} r={4} fill="#fff" opacity={0.6}/>
          <circle cx={eq.w * 0.85} cy={eq.h / 2} r={4} fill="#fff" opacity={0.6}/>
        </g>
      )
  }
}
