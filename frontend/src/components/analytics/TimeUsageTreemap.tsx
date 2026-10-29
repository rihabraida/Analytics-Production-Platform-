"use client"

import { useEffect, useState } from "react"
import type { TimeUsageTreeNode } from "@/lib/hooks/useAnalyticsExtras"
import { TREE_ID_COLOR } from "./palette"

interface Props {
  tree: TimeUsageTreeNode
  height?: number
}

interface LayoutItem {
  node: TimeUsageTreeNode
  x: number
  y: number
  w: number
  h: number
  depth: number
  kind: "leaf" | "label"
}

const LABEL_COL_RATIO = 0.18   // share of width reserved for non-leaf label column
const MIN_LABEL_W = 80
const MAX_LABEL_W = 180
const LEAF_PADDING = 8
const MIN_CHILD_H = 34         // minimum vertical space allocated to each child block

// Allocate child heights proportionally, but enforce MIN_CHILD_H so tiny slices stay readable.
function allocate(values: number[], total: number, parentH: number): number[] {
  const n = values.length
  if (n === 0) return []
  if (parentH <= MIN_CHILD_H * n) {
    // not enough room — split evenly
    return Array.from({ length: n }, () => parentH / n)
  }
  const proportional = values.map(v => (v / total) * parentH)
  const small = proportional.map(p => p < MIN_CHILD_H)
  const smallCount = small.filter(Boolean).length
  if (smallCount === 0) return proportional

  const reserved = smallCount * MIN_CHILD_H
  const remaining = parentH - reserved
  const largeTotal = values.reduce((s, v, i) => s + (small[i] ? 0 : v), 0)

  return values.map((v, i) =>
    small[i]
      ? MIN_CHILD_H
      : largeTotal > 0
        ? (v / largeTotal) * remaining
        : remaining / Math.max(1, n - smallCount),
  )
}

function layout(node: TimeUsageTreeNode, x: number, y: number, w: number, h: number, depth: number, out: LayoutItem[]): void {
  const hasChildren = node.children && node.children.length > 0

  if (!hasChildren) {
    out.push({ node, x, y, w, h, depth, kind: "leaf" })
    return
  }

  // Label column on the left. Width capped by min/max + must leave room for children.
  let labelW = Math.round(w * LABEL_COL_RATIO)
  labelW = Math.min(MAX_LABEL_W, Math.max(MIN_LABEL_W, labelW))
  if (labelW > w * 0.4) labelW = Math.floor(w * 0.4)

  out.push({ node, x, y, w: labelW, h, depth, kind: "label" })

  const childX = x + labelW
  const childW = w - labelW

  const values = node.children.map(c => Math.max(0, c.hours))
  const total = values.reduce((s, v) => s + v, 0)
  if (total <= 0) return

  const heights = allocate(values, total, h)
  let pos = y
  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i]
    const childH = heights[i]
    if (childH > 0.5) {
      layout(child, childX, pos, childW, childH, depth + 1, out)
    }
    pos += childH
  }
}

// OCP palette — see palette.ts. Loss leaves carry hue; "level" totals share neutral.
const COLOR_ACCENT: Record<string, string> = TREE_ID_COLOR

export default function TimeUsageTreemap({ tree, height = 480 }: Props) {
  const [selected, setSelected] = useState<TimeUsageTreeNode | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div style={{
      background: "#fff",
      borderRadius: 14,
      border: "1px solid rgba(190,202,188,0.30)",
      overflow: "hidden",
      display: "flex", flexDirection: "column",
    }}>
      {/* Header — compact, no legend (legend moved to footer for narrow cards) */}
      <div style={{ padding: "16px 22px", borderBottom: "1px solid #edeeeb" }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", color: "#00612c", fontFamily: "'IBM Plex Mono', monospace" }}>
          TIME USAGE MODEL
        </div>
        <h3 style={{ margin: "4px 0 0", fontSize: 16, fontWeight: 800, letterSpacing: "-0.02em", color: "#191c1a" }}>
          Calendar Time Allocation
        </h3>
        <p style={{ margin: "4px 0 0", fontSize: 11.5, color: "#6f7a6e" }}>
          Click any colored block to inspect its events.
        </p>
      </div>

      <Layout tree={tree} height={height} hovered={hovered} setHovered={setHovered} setSelected={setSelected}/>

      {/* Footer legend — wraps cleanly inside narrow cards */}
      <div style={{
        padding: "10px 22px 14px", borderTop: "1px solid #edeeeb",
        display: "flex", flexWrap: "wrap", gap: 10,
      }}>
        <Legend />
      </div>

      {selected && <DetailsModal node={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

function Layout({ tree, height, hovered, setHovered, setSelected }: {
  tree: TimeUsageTreeNode
  height: number
  hovered: string | null
  setHovered: (id: string | null) => void
  setSelected: (n: TimeUsageTreeNode | null) => void
}) {
  const items: LayoutItem[] = []
  layout(tree, 0, 0, 1000, height, 0, items)

  return (
    <div style={{ position: "relative", height, background: "#f8faf6", flexShrink: 0 }}>
      <svg viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" style={{ width: "100%", height: "100%", display: "block" }}/>
      <div style={{ position: "absolute", inset: 0 }}>
        {items.map((it, i) => it.kind === "label"
          ? <LabelCell key={i} item={it} />
          : <LeafCell key={i} item={it} hovered={hovered === it.node.id} setHovered={setHovered} onClick={() => it.node.events.length > 0 && setSelected(it.node)} />
        )}
      </div>
    </div>
  )
}

function LabelCell({ item }: { item: LayoutItem }) {
  const accent = COLOR_ACCENT[item.node.id] ?? "#cbd5e1"
  return (
    <div
      style={{
        position: "absolute",
        left: `${item.x / 10}%`, top: item.y,
        width: `${item.w / 10}%`, height: item.h,
        background: `linear-gradient(180deg, ${accent}1f 0%, ${accent}0a 100%)`,
        borderLeft: `4px solid ${accent}`,
        borderRight: "1px solid #edeeeb",
        borderBottom: "1px solid #edeeeb",
        display: "flex", flexDirection: "column", justifyContent: "center",
        padding: "10px 12px",
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      <span style={{
        fontSize: 8.5, fontWeight: 800, letterSpacing: "0.14em",
        color: accent, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase",
        marginBottom: 4,
      }}>
        Group
      </span>
      <span style={{
        fontSize: 12, fontWeight: 800, letterSpacing: "-0.01em",
        color: "#191c1a", lineHeight: 1.2,
        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
      }}>
        {item.node.name}
      </span>
      <span style={{
        marginTop: 5, fontSize: 16, fontWeight: 900,
        color: "#191c1a", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "-0.02em",
      }}>
        {item.node.hours.toFixed(1)}<span style={{ fontSize: 10, color: "#6f7a6e", marginLeft: 2, fontWeight: 700 }}>h</span>
      </span>
    </div>
  )
}

function LeafCell({ item, hovered, setHovered, onClick }: {
  item: LayoutItem
  hovered: boolean
  setHovered: (id: string | null) => void
  onClick: () => void
}) {
  const accent = COLOR_ACCENT[item.node.id] ?? "#94a3b8"
  const hasEvents = item.node.events.length > 0
  const compact = item.h < 56
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(item.node.id)}
      onMouseLeave={() => setHovered(null)}
      style={{
        position: "absolute",
        left: `${item.x / 10}%`, top: item.y,
        width: `${item.w / 10}%`, height: item.h,
        background: hovered ? `${accent}38` : `${accent}1c`,
        borderRight: "1px solid #edeeeb",
        borderBottom: "1px solid #edeeeb",
        cursor: hasEvents ? "pointer" : "default",
        transition: "background 0.18s ease",
        padding: compact ? "6px 14px" : `${LEAF_PADDING}px 16px`,
        boxSizing: "border-box",
        overflow: "hidden",
        display: "flex", flexDirection: "column",
        justifyContent: compact ? "center" : "flex-start",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
        <span style={{
          width: 9, height: 9, borderRadius: 2,
          background: accent, flexShrink: 0,
          boxShadow: `0 0 0 2px ${accent}33`,
        }}/>
        <span style={{
          fontSize: 11.5,
          fontWeight: 800, letterSpacing: "-0.01em",
          color: "#191c1a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          minWidth: 0,
        }}>
          {item.node.name}
        </span>
        <span style={{
          marginLeft: "auto",
          fontSize: 11.5,
          fontWeight: 900, color: "#191c1a",
          fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "-0.01em",
          flexShrink: 0,
        }}>
          {item.node.hours.toFixed(1)}h
        </span>
      </div>
      {hasEvents && !compact && (
        <span style={{
          marginTop: 4, fontSize: 10, fontWeight: 600,
          color: hovered ? accent : "#6f7a6e",
          letterSpacing: "0.04em",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {item.node.events.length} event{item.node.events.length !== 1 ? "s" : ""} · click →
        </span>
      )}
    </div>
  )
}

function Legend() {
  const items: { id: string; label: string }[] = [
    { id: "operating",                label: "Operating" },
    { id: "operational-delays",       label: "Op. Delays" },
    { id: "standby",                  label: "Standby" },
    { id: "unscheduled-maintenance",  label: "Unsched. Maint" },
    { id: "scheduled-maintenance",    label: "Sched. Maint" },
  ]
  return (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      {items.map(i => (
        <div key={i.id} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: COLOR_ACCENT[i.id] }}/>
          <span style={{ fontSize: 10, fontWeight: 600, color: "#3f493f" }}>{i.label}</span>
        </div>
      ))}
    </div>
  )
}

function DetailsModal({ node, onClose }: { node: TimeUsageTreeNode; onClose: () => void }) {
  const total = node.events.reduce((s, e) => s + e.durationHours, 0)
  const accent = COLOR_ACCENT[node.id] ?? "#475569"
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const t = requestAnimationFrame(() => setMounted(true))
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      cancelAnimationFrame(t)
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: mounted ? "rgba(15,23,42,0.55)" : "rgba(15,23,42,0)",
        backdropFilter: mounted ? "blur(6px)" : "blur(0px)",
        WebkitBackdropFilter: mounted ? "blur(6px)" : "blur(0px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 1000,
        transition: "background 220ms ease, backdrop-filter 220ms ease",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: "#fff",
          borderRadius: 20,
          width: "min(960px, 94vw)",
          maxHeight: "86vh",
          overflow: "hidden",
          display: "flex", flexDirection: "column",
          boxShadow: "0 30px 90px rgba(15,23,42,0.30), 0 2px 8px rgba(15,23,42,0.08)",
          transform: mounted ? "translateY(0) scale(1)" : "translateY(12px) scale(0.97)",
          opacity: mounted ? 1 : 0,
          transition: "transform 260ms cubic-bezier(0.2, 0.9, 0.25, 1), opacity 200ms ease",
        }}
      >
        {/* Header with accent gradient band */}
        <div style={{
          position: "relative",
          padding: "26px 32px 22px",
          borderBottom: "1px solid #edeeeb",
          background: `linear-gradient(135deg, ${accent}14 0%, ${accent}03 60%, transparent 100%)`,
        }}>
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 3,
            background: `linear-gradient(90deg, ${accent}, ${accent}66)`,
          }}/>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                fontSize: 10, fontWeight: 800, letterSpacing: "0.16em",
                color: accent, fontFamily: "'IBM Plex Mono', monospace",
              }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: accent, boxShadow: `0 0 0 3px ${accent}22` }}/>
                TIME USAGE DETAILS
              </div>
              <h2 style={{ margin: "10px 0 0", fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em", color: "#0f172a" }}>
                {node.name}
              </h2>
              <div style={{ display: "flex", gap: 22, marginTop: 14 }}>
                <Metric label="Total Hours" value={`${total.toFixed(2)}h`} tone={accent}/>
                <Metric label="Events" value={`${node.events.length}`}/>
                <Metric label="Avg Duration" value={node.events.length > 0 ? `${(total / node.events.length).toFixed(2)}h` : "—"}/>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              style={{
                width: 36, height: 36, borderRadius: 10,
                border: "1px solid #edeeeb",
                background: "#fff",
                color: "#6f7a6e",
                cursor: "pointer",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                fontSize: 20, lineHeight: 1,
                transition: "background 0.15s ease, color 0.15s ease, border-color 0.15s ease",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "#f8faf6"; e.currentTarget.style.color = "#191c1a"; e.currentTarget.style.borderColor = "#cbd5d1" }}
              onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#6f7a6e"; e.currentTarget.style.borderColor = "#edeeeb" }}
            >×</button>
          </div>
        </div>

        <div style={{ overflow: "auto", padding: "8px 32px 24px" }}>
          <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0, fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: "left", color: "#3f493f" }}>
                <th style={th}>Category</th>
                <th style={th}>Area</th>
                <th style={th}>Equipment</th>
                <th style={{ ...th, textAlign: "right" }}>Duration</th>
              </tr>
            </thead>
            <tbody>
              {node.events.map((e, i) => (
                <tr key={i} style={{ borderTop: "1px solid #f2f4f1" }}>
                  <td style={td}>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 8,
                      padding: "3px 10px", borderRadius: 999,
                      background: `${accent}14`, color: accent,
                      fontSize: 11, fontWeight: 700,
                    }}>{e.reasonLabel ?? "—"}</span>
                  </td>
                  <td style={td}>{e.area || "—"}</td>
                  <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", color: "#3f493f" }}>{e.equipment ?? "—"}</td>
                  <td style={{ ...td, textAlign: "right", fontWeight: 800, fontFamily: "'IBM Plex Mono', monospace" }}>
                    {e.durationHours.toFixed(2)}<span style={{ color: "#6f7a6e", fontWeight: 600, marginLeft: 3 }}>h</span>
                  </td>
                </tr>
              ))}
              {node.events.length === 0 && (
                <tr><td colSpan={4} style={{ ...td, textAlign: "center", color: "#6f7a6e", padding: "40px 12px" }}>
                  No events in this period.
                </td></tr>
              )}
            </tbody>
            {node.events.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={3} style={{ ...td, textAlign: "right", fontWeight: 800, borderTop: "2px solid #191c1a", paddingTop: 14 }}>Total</td>
                  <td style={{ ...td, textAlign: "right", fontWeight: 900, fontFamily: "'IBM Plex Mono', monospace", borderTop: "2px solid #191c1a", paddingTop: 14 }}>
                    {total.toFixed(2)}<span style={{ color: "#6f7a6e", fontWeight: 600, marginLeft: 3 }}>h</span>
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  )
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <div style={{
        fontSize: 9, fontWeight: 800, letterSpacing: "0.14em",
        color: "#6f7a6e", textTransform: "uppercase",
        fontFamily: "'IBM Plex Mono', monospace",
      }}>{label}</div>
      <div style={{
        marginTop: 3, fontSize: 18, fontWeight: 800,
        color: tone ?? "#191c1a",
        fontFamily: "'IBM Plex Mono', monospace",
        letterSpacing: "-0.01em",
      }}>{value}</div>
    </div>
  )
}

const th: React.CSSProperties = {
  padding: "10px 12px", fontSize: 10, fontWeight: 800,
  letterSpacing: "0.1em", textTransform: "uppercase", color: "#6f7a6e",
  borderBottom: "1px solid #e1e3e0",
}
const td: React.CSSProperties = {
  padding: "12px", fontSize: 13, color: "#191c1a", verticalAlign: "top",
}
