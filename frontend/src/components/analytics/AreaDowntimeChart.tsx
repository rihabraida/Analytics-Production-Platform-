"use client"

import { useMemo } from "react"
import type { TimeUsageTreeNode } from "@/lib/hooks/useAnalyticsExtras"
import { REASON_COLOR, REASON_LABEL } from "./palette"

interface Props {
  tree: TimeUsageTreeNode
}

// Loss leaves contain the actual events with area + reason information.
const LOSS_LEAVES = [
  "scheduled-maintenance",
  "unscheduled-maintenance",
  "operational-delays",
  "standby",
] as const

interface AreaRow {
  area: string
  total: number
  byReason: Record<string, number>
  eventCount: number
}

function collectEvents(node: TimeUsageTreeNode, acc: { area: string; reason: string | null; durationHours: number }[]) {
  if (node.isLeaf && (LOSS_LEAVES as readonly string[]).includes(node.id)) {
    for (const e of node.events) {
      acc.push({ area: e.area || "Unassigned", reason: e.reason, durationHours: e.durationHours })
    }
    return
  }
  for (const c of node.children) collectEvents(c, acc)
}

export default function AreaDowntimeChart({ tree }: Props) {
  const { rows, allReasons, maxTotal } = useMemo(() => {
    const events: { area: string; reason: string | null; durationHours: number }[] = []
    collectEvents(tree, events)

    const byArea = new Map<string, AreaRow>()
    for (const e of events) {
      if (!byArea.has(e.area)) byArea.set(e.area, { area: e.area, total: 0, byReason: {}, eventCount: 0 })
      const row = byArea.get(e.area)!
      const key = e.reason ?? "UNKNOWN"
      row.byReason[key] = (row.byReason[key] ?? 0) + e.durationHours
      row.total += e.durationHours
      row.eventCount += 1
    }

    const rows = Array.from(byArea.values())
      .filter(r => r.total > 0.001)
      .sort((a, b) => b.total - a.total)

    const reasonSet = new Set<string>()
    for (const r of rows) for (const k of Object.keys(r.byReason)) reasonSet.add(k)

    const allReasons = Array.from(reasonSet)
      .sort((a, b) => {
        const ta = rows.reduce((s, r) => s + (r.byReason[a] ?? 0), 0)
        const tb = rows.reduce((s, r) => s + (r.byReason[b] ?? 0), 0)
        return tb - ta
      })

    const maxTotal = Math.max(1, ...rows.map(r => r.total))

    return { rows, allReasons, maxTotal }
  }, [tree])

  return (
    <div style={{
      background: "#fff",
      borderRadius: 16,
      border: "1px solid rgba(190,202,188,0.25)",
      overflow: "hidden",
      display: "flex", flexDirection: "column",
    }}>
      <div style={{ padding: "20px 24px", borderBottom: "1px solid #edeeeb" }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", color: "#00612c", fontFamily: "monospace" }}>
          AREA DISTRIBUTION
        </div>
        <h3 style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>
          Downtime by Area — split by reason
        </h3>
        <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6f7a6e" }}>
          Hours of unplanned + planned downtime per area. Each bar is segmented by root-cause reason.
        </p>
      </div>

      {rows.length === 0 ? (
        <div style={{ padding: 48, textAlign: "center", color: "#6f7a6e", fontSize: 13 }}>
          No downtime recorded across areas in this window.
        </div>
      ) : (
        <div style={{ padding: "20px 24px 22px", display: "flex", flexDirection: "column", gap: 14 }}>
          {rows.map(r => (
            <AreaRowView key={r.area} row={r} maxTotal={maxTotal} reasons={allReasons}/>
          ))}

          {/* Legend */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 6, paddingTop: 12, borderTop: "1px dashed #edeeeb" }}>
            {allReasons.map(k => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: REASON_COLOR[k] ?? "#6b7280" }}/>
                <span style={{ fontSize: 11, fontWeight: 600, color: "#3f493f" }}>{REASON_LABEL[k] ?? k}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function AreaRowView({ row, maxTotal, reasons }: { row: AreaRow; maxTotal: number; reasons: string[] }) {
  const widthPct = (row.total / maxTotal) * 100

  return (
    <div style={{ display: "grid", gridTemplateColumns: "150px 1fr 110px", gap: 14, alignItems: "center" }}>
      <div style={{ minWidth: 0 }}>
        <div style={{
          fontSize: 13, fontWeight: 800, color: "#191c1a",
          letterSpacing: "-0.01em", whiteSpace: "nowrap",
          overflow: "hidden", textOverflow: "ellipsis",
        }} title={row.area}>
          {row.area}
        </div>
        <div style={{ fontSize: 10, fontWeight: 700, color: "#6f7a6e", letterSpacing: "0.08em", marginTop: 2 }}>
          {row.eventCount} EVENT{row.eventCount !== 1 ? "S" : ""}
        </div>
      </div>

      <div style={{ position: "relative", height: 22, background: "#f1f5f0", borderRadius: 6, overflow: "hidden" }}>
        <div style={{
          display: "flex", height: "100%",
          width: `${widthPct}%`,
          transition: "width 0.3s ease",
        }}>
          {reasons.map(k => {
            const v = row.byReason[k] ?? 0
            if (v <= 0) return null
            const pct = (v / row.total) * 100
            return (
              <div
                key={k}
                title={`${REASON_LABEL[k] ?? k} — ${v.toFixed(2)}h`}
                style={{
                  width: `${pct}%`,
                  background: REASON_COLOR[k] ?? "#6b7280",
                  opacity: 0.95,
                }}
              />
            )
          })}
        </div>
      </div>

      <div style={{
        fontSize: 15, fontWeight: 900, color: "#191c1a",
        fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "-0.01em",
        textAlign: "right",
      }}>
        {row.total.toFixed(1)}<span style={{ fontSize: 11, color: "#6f7a6e", marginLeft: 3, fontWeight: 700 }}>h</span>
      </div>
    </div>
  )
}
