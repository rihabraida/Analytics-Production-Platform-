"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  EquipmentNode,
  EquipmentStatus,
  INSTRUMENT_META,
  STREAM_META,
} from "./PlantSchema"
import type { AreaLayout, Connection, StreamType } from "./layouts"

// Self-contained zoomable, pannable rendering of every plant area on one
// SVG canvas. Each area is drawn inside its own framed region; areas are
// laid out in a 3-column × 2-row grid. The user controls zoom via mouse
// wheel + buttons, and pans by dragging.

const STREAM_TYPES: StreamType[] = [
  "slurry","water","reagent","concentrate","tailings","filtrate","feed","process",
]

// Tied to the page-level STATUS_META — see app/(dashboard)/plant-view/page.tsx.
// idle shares the running treatment (no separate visual class anymore).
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
const DEFAULT_OFFSETS: Record<number, number[]> = {
  1: [0.5], 2: [0.35, 0.65], 3: [0.28, 0.5, 0.72], 4: [0.22, 0.4, 0.6, 0.78],
}

// ────────────────────────────────────────────────────────────────────────────
// Layout
// ────────────────────────────────────────────────────────────────────────────

// Areas are no longer drawn as separate framed cards. Equipment groups sit
// directly on the canvas; the gaps below are just enough breathing room for
// equipment labels (which extend ~36px below each shape) and a subtle area
// caption above each region.
const FRAME_PADDING_X = 0
const FRAME_PADDING_TOP = 38     // room for the area caption
const FRAME_PADDING_BOTTOM = 40  // room for the equipment labels
const ROW_GAP = 90
const COL_GAP = 90
const GLOBAL_MARGIN = 80

type AreaWithStatus = Omit<AreaLayout, "equipment"> & { equipment: EquipmentNode[] }
type Placement = { x: number; y: number; frameW: number; frameH: number }

function computeLayout(areas: AreaWithStatus[]): {
  placements: Map<string, Placement>
  canvasW: number
  canvasH: number
} {
  // Fixed 3-column grid → row 0: areas 0..2; row 1: areas 3..5
  const cols = 3
  const grid: AreaWithStatus[][] = []
  for (let i = 0; i < areas.length; i += cols) {
    grid.push(areas.slice(i, i + cols))
  }

  const colMaxW: number[] = Array(cols).fill(0)
  const rowMaxH: number[] = Array(grid.length).fill(0)

  grid.forEach((row, r) => row.forEach((a, c) => {
    const fw = a.viewBox[0] + FRAME_PADDING_X * 2
    const fh = a.viewBox[1] + FRAME_PADDING_TOP + FRAME_PADDING_BOTTOM
    if (fw > colMaxW[c]) colMaxW[c] = fw
    if (fh > rowMaxH[r]) rowMaxH[r] = fh
  }))

  // X offsets per column
  const colX: number[] = []
  let cx = GLOBAL_MARGIN
  for (let c = 0; c < cols; c++) {
    colX.push(cx)
    cx += colMaxW[c] + COL_GAP
  }
  const canvasW = cx - COL_GAP + GLOBAL_MARGIN

  // Y offsets per row
  const rowY: number[] = []
  let ry = GLOBAL_MARGIN
  for (let r = 0; r < grid.length; r++) {
    rowY.push(ry)
    ry += rowMaxH[r] + ROW_GAP
  }
  const canvasH = ry - ROW_GAP + GLOBAL_MARGIN

  const placements = new Map<string, Placement>()
  grid.forEach((row, r) => row.forEach((a, c) => {
    const fw = a.viewBox[0] + FRAME_PADDING_X * 2
    const fh = a.viewBox[1] + FRAME_PADDING_TOP + FRAME_PADDING_BOTTOM
    // Center each area within its column/row max box
    const x = colX[c] + (colMaxW[c] - fw) / 2
    const y = rowY[r]
    placements.set(a.slug, { x, y, frameW: fw, frameH: fh })
  }))

  return { placements, canvasW, canvasH }
}

// ────────────────────────────────────────────────────────────────────────────
// Render
// ────────────────────────────────────────────────────────────────────────────

interface Props {
  areas: AreaWithStatus[]
  onEquipmentClick?: (areaSlug: string, eq: EquipmentNode) => void
}

const ZOOM_MIN = 0.15
const ZOOM_MAX = 3.5

export default function GlobalPlantSchema({ areas, onEquipmentClick }: Props) {
  const { placements, canvasW, canvasH } = useMemo(() => computeLayout(areas), [areas])

  // viewBox (vbX, vbY, vbW, vbH) controls pan + zoom
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerSize, setContainerSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 })

  // initial zoom that fits the canvas
  const initialVB = useMemo(() => ({ x: 0, y: 0, w: canvasW, h: canvasH }), [canvasW, canvasH])
  const [vb, setVb] = useState(initialVB)
  const [hovered, setHovered] = useState<string | null>(null)

  // Track container size for accurate wheel-zoom around cursor
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      setContainerSize({ w: r.width, h: r.height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Reset to fit when the layout changes (e.g., area list changes)
  useEffect(() => {
    setVb(initialVB)
  }, [initialVB])

  // ── Zoom / pan helpers ──────────────────────────────────────────────────
  const zoomFactor = canvasW / vb.w   // 1 = fit; >1 = zoomed in

  const clampVB = useCallback((next: { x: number; y: number; w: number; h: number }) => {
    // Don't allow zooming out past the canvas size
    const maxW = canvasW / ZOOM_MIN
    const maxH = canvasH / ZOOM_MIN
    const minW = canvasW / ZOOM_MAX
    const minH = canvasH / ZOOM_MAX
    let { x, y, w, h } = next
    w = Math.max(minW, Math.min(maxW, w))
    h = Math.max(minH, Math.min(maxH, h))
    // Allow pan beyond bounds for ergonomic use; cap at +/- canvas
    const padX = canvasW * 0.6
    const padY = canvasH * 0.6
    x = Math.max(-padX, Math.min(canvasW + padX - w, x))
    y = Math.max(-padY, Math.min(canvasH + padY - h, y))
    return { x, y, w, h }
  }, [canvasW, canvasH])

  const zoomBy = useCallback((delta: number, anchor?: { cx: number; cy: number }, step?: number) => {
    setVb(prev => {
      // delta < 0 = zoom in. `step` controls magnitude per call. Wheel uses a
      // gentle 1.06 so a single notch barely jumps; buttons use 1.10 so a
      // click is still felt without overshooting.
      const k = step ?? 1.06
      const factor = delta < 0 ? k : 1 / k
      const nw = prev.w / factor
      const nh = prev.h / factor

      // Anchor zoom around the given point in the SVG's user-space.
      let nx = prev.x + (prev.w - nw) / 2
      let ny = prev.y + (prev.h - nh) / 2
      if (anchor) {
        const ax = anchor.cx
        const ay = anchor.cy
        const fracX = (ax - prev.x) / prev.w
        const fracY = (ay - prev.y) / prev.h
        nx = ax - fracX * nw
        ny = ay - fracY * nh
      }
      return clampVB({ x: nx, y: ny, w: nw, h: nh })
    })
  }, [clampVB])

  // ── Wheel zoom ───────────────────────────────────────────────────────────
  // Use a non-passive native listener so preventDefault works in modern browsers
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const cx = vb.x + ((e.clientX - rect.left) / rect.width) * vb.w
      const cy = vb.y + ((e.clientY - rect.top) / rect.height) * vb.h
      // Cap intensity so trackpads with large delta can't fling, but keep
      // the per-notch motion meaningful.
      const intensity = Math.min(Math.abs(e.deltaY) / 100, 1)
      const step = 1 + 0.13 * intensity
      zoomBy(e.deltaY, { cx, cy }, step)
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [vb, zoomBy])

  // ── Drag to pan ─────────────────────────────────────────────────────────
  // We deliberately avoid setPointerCapture and the React onPointer* handlers
  // so a pointerdown on the floating zoom buttons isn't hijacked by the
  // container. Instead we install window listeners only after a real drag
  // starts on the SVG background.
  const [dragging, setDragging] = useState(false)

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    // Skip if the user clicked a control (zoom buttons, close buttons, etc.).
    if ((e.target as Element).closest("button, a, [data-no-drag]")) return
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const startX = e.clientX
    const startY = e.clientY
    const startVbX = vb.x
    const startVbY = vb.y
    const startVbW = vb.w
    const startVbH = vb.h
    setDragging(true)

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startX) * (startVbW / rect.width)
      const dy = (ev.clientY - startY) * (startVbH / rect.height)
      setVb(clampVB({ x: startVbX - dx, y: startVbY - dy, w: startVbW, h: startVbH }))
    }
    const onUp = () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
      setDragging(false)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  // ── Connection rendering (per-area) ─────────────────────────────────────
  function renderConnection(
    eqList: EquipmentNode[],
    c: Connection,
    keyHint: string,
  ) {
    const a = eqList.find(e => e.id === c.from)
    const b = eqList.find(e => e.id === c.to)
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
    const obstacles: Rect[] = eqList.map(e => ({ x: e.x, y: e.y, w: e.w, h: e.h + 32 }))

    const charW = 5.5
    const chipH = 13
    const chipW = c.pipeSize ? c.pipeSize.length * charW + 8 : 0
    const chipPt = c.pipeSize ? bestChipPoint(pts, obstacles, chipW, chipH) : null

    const instruments = c.instruments ?? []
    const offsets = instruments.map((it, i) =>
      it.offset ?? (DEFAULT_OFFSETS[instruments.length] ?? DEFAULT_OFFSETS[4])[i] ?? 0.5,
    )
    const badgeR = 7

    const labelText = c.label
    const labelW = labelText ? labelText.length * 5.4 + 8 : 0
    const labelH = 12
    const labelPt = labelText ? bestChipPoint(pts, obstacles, labelW, labelH) : null

    return (
      <g key={keyHint}>
        <polyline points={pointsStr} fill="none" stroke={streamColor} strokeWidth={2} strokeOpacity={0.85} markerEnd={`url(#g-arrow-${stream})`}/>
        {chipPt && c.pipeSize && (
          <g transform={`translate(${chipPt.x - chipW / 2}, ${chipPt.y - chipH / 2})`}>
            <rect width={chipW} height={chipH} rx={2.5} fill="#fff" stroke="#94a3b8" strokeWidth={1}/>
            <text x={chipW / 2} y={chipH / 2 + 3} textAnchor="middle" fontFamily="monospace" fontSize={8} fontWeight={700} fill="#475569">{c.pipeSize}</text>
          </g>
        )}
        {labelPt && labelText && (
          <g transform={`translate(${labelPt.x - labelW / 2}, ${labelPt.y - labelH / 2})`}>
            <rect width={labelW} height={labelH} rx={2} fill={streamColor} stroke="#fff" strokeWidth={1}/>
            <text x={labelW / 2} y={labelH / 2 + 3} textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif" fontSize={8} fontWeight={800} fill="#fff" letterSpacing="0.05em">{labelText}</text>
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
              <text textAnchor="middle" y={2.8} fontSize={8.5} fontWeight={900} fill="#fff" fontFamily="'Plus Jakarta Sans', sans-serif">{meta.letter}</text>
            </g>
          )
        })}
      </g>
    )
  }

  function renderEquipment(area: AreaWithStatus, eq: EquipmentNode) {
    const fill = STATUS_FILL[eq.status]
    const stroke = STATUS_STROKE[eq.status]
    const isAlert = eq.status === "stopped" || eq.status === "maintenance"
    const id = `${area.slug}/${eq.id}`
    return (
      <g
        key={eq.id}
        transform={`translate(${eq.x}, ${eq.y})`}
        style={{ cursor: "pointer" }}
        onClick={(e) => { e.stopPropagation(); onEquipmentClick?.(area.slug, eq) }}
        onMouseEnter={() => setHovered(id)}
        onMouseLeave={() => setHovered(null)}
      >
        <EquipmentShape eq={eq} fill={fill} stroke={stroke} hovered={hovered === id} />
        <text x={eq.w / 2} y={eq.h + 16} textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif" fontSize={11} fontWeight={700} fill="#191c1a" stroke="#f8faf6" strokeWidth={3} paintOrder="stroke">{eq.tag}</text>
        <text x={eq.w / 2} y={eq.h + 30} textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif" fontSize={9} fill="#6f7a6e" stroke="#f8faf6" strokeWidth={3} paintOrder="stroke">{eq.label}</text>
        {isAlert && (
          <g className="g-pulse" transform={`translate(${eq.w - 14}, -10)`}>
            <circle r={9} fill={fill} stroke="#fff" strokeWidth={2}/>
            <text textAnchor="middle" y={3.5} fontSize={11} fontWeight={900} fill="#fff">!</text>
          </g>
        )}
      </g>
    )
  }

  // ── Inter-area links — routed equipment-to-equipment ────────────────────
  // Only the important material flow paths from the BBP flowsheet:
  //   1. HANDLING.bin-01      → CLASSIFICATION.tank-fd  (ore feed)
  //   2. CLASSIFICATION.cyc-01 → FLOTATION.cond-01      (classified slurry)
  //   3. FLOTATION.tank-cc    → DECANTATION.thick-01    (concentrate)
  //   4. FLOTATION.tank-tl    → DECANTATION.thick-02    (tailings)
  //   5. REAGENT.to-cond      → FLOTATION.cond-01       (reagent dosing)
  // Auxiliary process water from BASIN is intentionally omitted.

  type Side = "right" | "left" | "top" | "bottom"
  type RouteKind = "horizontalL" | "downCorridorUp" | "upCorridorUp"
  interface InterAreaLink {
    fromArea: string
    fromEq:   string
    fromSide?: Side
    toArea:   string
    toEq:     string
    toSide?:  Side
    route:    RouteKind
    routeOpts?: { exitDx?: number; entryDx?: number; corridorDy?: number }
    streamType: StreamType
    label?:     string
    pipeSize?:  string
  }

  const INTER_AREA_LINKS: InterAreaLink[] = [
    {
      fromArea: "handling", fromEq: "bin-01",
      toArea: "classification", toEq: "tank-fd",
      route: "horizontalL",
      streamType: "feed", label: "ORE FEED", pipeSize: "DN450",
    },
    {
      fromArea: "classification", fromEq: "cyc-01",
      toArea: "flotation", toEq: "cond-01",
      route: "horizontalL",
      streamType: "slurry", label: "U/F SLURRY", pipeSize: "DN300",
    },
    {
      fromArea: "flotation", fromEq: "tank-cc", fromSide: "right",
      toArea: "decantation", toEq: "thick-01", toSide: "top",
      route: "downCorridorUp",
      routeOpts: { exitDx: 60, corridorDy: -28 },
      streamType: "concentrate", label: "CONC", pipeSize: "DN300",
    },
    {
      fromArea: "flotation", fromEq: "tank-tl", fromSide: "right",
      toArea: "decantation", toEq: "thick-02", toSide: "top",
      route: "downCorridorUp",
      routeOpts: { exitDx: 110, corridorDy: 24, entryDx: 36 },
      streamType: "tailings", label: "TAIL", pipeSize: "DN550",
    },
    {
      fromArea: "reagent", fromEq: "to-cond", fromSide: "right",
      toArea: "flotation", toEq: "cond-01", toSide: "bottom",
      route: "upCorridorUp",
      streamType: "reagent", label: "REAG", pipeSize: "DN100",
    },
  ]

  function computeEqEdge(area: AreaWithStatus, eqId: string, place: Placement, side: Side): Pt | null {
    const eq = area.equipment.find(e => e.id === eqId)
    if (!eq) return null
    const baseX = place.x + FRAME_PADDING_X + eq.x
    const baseY = place.y + FRAME_PADDING_TOP + eq.y
    switch (side) {
      case "right":  return { x: baseX + eq.w,   y: baseY + eq.h / 2 }
      case "left":   return { x: baseX,          y: baseY + eq.h / 2 }
      case "top":    return { x: baseX + eq.w/2, y: baseY }
      case "bottom": return { x: baseX + eq.w/2, y: baseY + eq.h }
    }
  }

  // Vertical centre of the gap between row 0 and row 1, used as the
  // horizontal corridor for cross-row pipe runs.
  function rowGapY(): number {
    const r0 = placements.get("classification")
    const r1 = placements.get("decantation")
    if (!r0 || !r1) return 900
    return (r0.y + r0.frameH + r1.y) / 2
  }

  function buildPolyline(link: InterAreaLink, s: Pt, e: Pt): Pt[] {
    const o = link.routeOpts ?? {}
    switch (link.route) {
      case "horizontalL": {
        const midX = (s.x + e.x) / 2
        return [s, { x: midX, y: s.y }, { x: midX, y: e.y }, e]
      }
      case "downCorridorUp": {
        const exitX = s.x + (o.exitDx ?? 60)
        const cy = rowGapY() + (o.corridorDy ?? 0)
        const entryX = e.x + (o.entryDx ?? 0)
        return [
          s,
          { x: exitX,  y: s.y },
          { x: exitX,  y: cy  },
          { x: entryX, y: cy  },
          { x: entryX, y: e.y },
          e,
        ]
      }
      case "upCorridorUp": {
        const cy = rowGapY() + (o.corridorDy ?? 0)
        return [
          s,
          { x: s.x, y: cy  },
          { x: e.x, y: cy  },
          e,
        ]
      }
    }
  }

  function renderInterAreaLink(link: InterAreaLink, key: string) {
    const fromArea = areas.find(a => a.slug === link.fromArea)
    const toArea   = areas.find(a => a.slug === link.toArea)
    if (!fromArea || !toArea) return null
    const fromPlace = placements.get(link.fromArea)
    const toPlace   = placements.get(link.toArea)
    if (!fromPlace || !toPlace) return null
    const s = computeEqEdge(fromArea, link.fromEq, fromPlace, link.fromSide ?? "right")
    const e = computeEqEdge(toArea,   link.toEq,   toPlace,   link.toSide   ?? "left")
    if (!s || !e) return null

    const pts = buildPolyline(link, s, e)
    const pointsStr = pts.map(p => `${p.x},${p.y}`).join(" ")
    const color = STREAM_META[link.streamType].color

    // Pipe-size chip on the longest segment; label chip on the second-longest.
    const segLens = pts.slice(0, -1).map((p, i) => Math.hypot(pts[i + 1].x - p.x, pts[i + 1].y - p.y))
    const order = segLens.map((len, i) => ({ i, len })).sort((a, b) => b.len - a.len)
    const segMid = (i: number): Pt => ({ x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 })

    const charW = 5.5
    const chipH = 14
    const chipW = link.pipeSize ? link.pipeSize.length * charW + 10 : 0
    const pipeChipPt = link.pipeSize && order.length > 0 ? segMid(order[0].i) : null

    const labelW = link.label ? link.label.length * 6 + 14 : 0
    const labelH = 16
    const labelPt = link.label && order.length > 1 ? segMid(order[1].i) : (link.label && order.length > 0 ? segMid(order[0].i) : null)

    return (
      <g key={key}>
        <polyline points={pointsStr} fill="none" stroke={color} strokeWidth={2.6} strokeOpacity={0.95} markerEnd={`url(#g-arrow-${link.streamType})`}/>
        {pipeChipPt && link.pipeSize && (
          <g transform={`translate(${pipeChipPt.x - chipW / 2}, ${pipeChipPt.y - chipH / 2})`}>
            <rect width={chipW} height={chipH} rx={3} fill="#fff" stroke="#94a3b8" strokeWidth={1}/>
            <text x={chipW / 2} y={chipH / 2 + 3.5} textAnchor="middle" fontFamily="monospace" fontSize={9} fontWeight={700} fill="#475569">{link.pipeSize}</text>
          </g>
        )}
        {labelPt && link.label && (
          <g transform={`translate(${labelPt.x - labelW / 2}, ${labelPt.y - labelH / 2})`}>
            <rect width={labelW} height={labelH} rx={4} fill={color} stroke="#fff" strokeWidth={1.5}/>
            <text x={labelW / 2} y={labelH / 2 + 3.6} textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif" fontSize={10} fontWeight={900} fill="#fff" letterSpacing="0.06em">{link.label}</text>
          </g>
        )}
      </g>
    )
  }

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div
      ref={containerRef}
      onMouseDown={onMouseDown}
      style={{
        position: "relative",
        flex: 1,
        width: "100%",
        height: "100%",
        minHeight: 400,
        background: "#f4f6f1",
        overflow: "hidden",
        cursor: dragging ? "grabbing" : "grab",
        userSelect: "none",
        touchAction: "none",
      }}
    >
      <svg
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <defs>
          {STREAM_TYPES.map(s => (
            <marker key={s} id={`g-arrow-${s}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill={STREAM_META[s].color}/>
            </marker>
          ))}
          <pattern id="g-grid" x={0} y={0} width={120} height={120} patternUnits="userSpaceOnUse">
            <path d="M 120 0 L 0 0 0 120" fill="none" stroke="rgba(0,97,44,0.05)" strokeWidth={1}/>
          </pattern>
          <style>{`
            @keyframes gPlantPulse { 0%,100% { opacity: 1 } 50% { opacity: 0.5 } }
            .g-pulse { animation: gPlantPulse 1.2s ease-in-out infinite; }
          `}</style>
        </defs>

        {/* Background grid */}
        <rect x={-2000} y={-2000} width={canvasW + 4000} height={canvasH + 4000} fill="url(#g-grid)" />

        {/* Inter-area pipes (drawn first so equipment sits on top) */}
        {INTER_AREA_LINKS.map((link, i) => renderInterAreaLink(link, `inter-${i}`))}

        {/* Areas — no frames, only an unobtrusive caption above each. */}
        {areas.map(area => {
          const p = placements.get(area.slug)
          if (!p) return null
          return (
            <g key={area.slug} transform={`translate(${p.x}, ${p.y})`}>
              {/* Caption strip — small text label, transparent background.
                  Pure annotation; doesn't visually box the area. */}
              <g transform={`translate(${FRAME_PADDING_X}, 0)`}>
                <line x1={0} x2={28} y1={20} y2={20} stroke="#00612c" strokeWidth={2}/>
                <text x={36} y={16} fontSize={9} fontWeight={800} fill="#00612c" letterSpacing="0.18em" fontFamily="'Plus Jakarta Sans', sans-serif">
                  {area.slug.toUpperCase()}
                </text>
                <text x={36} y={28} fontSize={13} fontWeight={900} fill="#0e3d22" letterSpacing="-0.01em" fontFamily="'Plus Jakarta Sans', sans-serif">
                  {area.name}
                </text>
              </g>

              {/* Inner equipment + intra-area pipes */}
              <g transform={`translate(${FRAME_PADDING_X}, ${FRAME_PADDING_TOP})`}>
                {area.connections.map((c, i) => renderConnection(area.equipment, c, `${area.slug}-c-${i}`))}
                {area.equipment.map(eq => renderEquipment(area, eq))}
              </g>
            </g>
          )
        })}
      </svg>

      {/* Floating zoom controls */}
      <div style={{
        position: "absolute", right: 18, bottom: 18,
        display: "flex", flexDirection: "column", gap: 6,
        background: "#fff", padding: 6, borderRadius: 12,
        border: "1px solid rgba(190,202,188,0.40)",
        boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
      }}>
        <ZoomBtn icon="add" onClick={() => zoomBy(-1, undefined, 1.20)} title="Zoom in"/>
        <ZoomBtn icon="remove" onClick={() => zoomBy(1, undefined, 1.20)} title="Zoom out"/>
        <ZoomBtn icon="crop_free" onClick={() => setVb(initialVB)} title="Fit to canvas"/>
        <ZoomBtn icon="filter_center_focus" onClick={() => setVb({ x: 0, y: 0, w: canvasW, h: canvasH })} title="Reset"/>
      </div>

      {/* Zoom percentage */}
      <div style={{
        position: "absolute", left: 18, bottom: 18,
        background: "#0e3d22", color: "#fff",
        padding: "8px 14px", borderRadius: 999,
        fontSize: 11, fontWeight: 800, letterSpacing: "0.08em",
        fontFamily: "'IBM Plex Mono', monospace",
        display: "flex", alignItems: "center", gap: 8,
        boxShadow: "0 6px 18px rgba(0,0,0,0.18)",
      }}>
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#a7f3d0" }}/>
        ZOOM {Math.round(zoomFactor * 100)}%
      </div>

      {/* Hint */}
      <div style={{
        position: "absolute", left: 18, top: 18,
        background: "rgba(255,255,255,0.92)",
        backdropFilter: "blur(4px)",
        padding: "8px 14px",
        borderRadius: 10,
        border: "1px solid rgba(190,202,188,0.40)",
        fontSize: 11, fontWeight: 600,
        color: "#3f493f", letterSpacing: "0.02em",
        display: "flex", alignItems: "center", gap: 10,
      }}>
        <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 14, color: "#00612c" }}>pan_tool</span>
          Drag to pan
        </span>
        <span style={{ width: 1, height: 12, background: "rgba(190,202,188,0.5)" }}/>
        <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 14, color: "#00612c" }}>zoom_in</span>
          Wheel to zoom
        </span>
      </div>
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// Sub-components
// ────────────────────────────────────────────────────────────────────────────

function ZoomBtn({ icon, onClick, title }: { icon: string; onClick: () => void; title: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      style={{
        width: 36, height: 36,
        background: "transparent",
        border: "none", borderRadius: 8,
        color: "#0e3d22",
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer",
        transition: "background 0.15s",
      }}
      onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,97,44,0.08)")}
      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
    >
      <span className="material-symbols-outlined" style={{ fontSize: 20, fontVariationSettings: "'FILL' 0, 'wght' 600" }}>
        {icon}
      </span>
    </button>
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
          <circle cx={eq.w / 2} cy={eq.h * 0.5} r={4} fill="#fff" opacity={0.7}/>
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
