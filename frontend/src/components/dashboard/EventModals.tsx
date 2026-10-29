"use client"

import { useEffect } from "react"

const C = {
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  surfaceContHigh:   "#e7e9e5",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  outlineVar:        "#becabc",
  primary:           "#00612c",
  primaryFixed:      "#99f7ab",
  error:             "#ba1a1a",
  warning:           "#7a5200",
  white:             "#ffffff",
}

export interface DetailEvent {
  id:              string
  areaName:        string
  departmentName?: string | null
  equipmentName?:  string | null
  createdByName?:  string | null
  isFullStop:      boolean
  reason:          string | null
  timeUsage:       string | null
  from:            string
  to:              string | null
  durationMinutes: number | null
  description?:    string
}

const REASON_LABELS: Record<string, string> = {
  BREAKDOWN: "Breakdown",
  PLANNED_MAINTENANCE: "Planned Maintenance",
  NO_DEMAND: "No Demand",
  CHANGEOVER: "Changeover",
  QUALITY_ISSUE: "Quality Issue",
  WAITING_MATERIAL: "Waiting Material",
  WAITING_OPERATOR: "Waiting Operator",
  OTHER: "Other",
}

const TIME_USAGE_LABELS: Record<string, string> = {
  PRODUCTIVE: "Productive",
  PLANNED_DOWNTIME: "Planned Downtime",
  UNPLANNED_DOWNTIME: "Unplanned Downtime",
  IDLE: "Idle",
  NO_DEMAND: "No Demand",
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—"
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  })
}

function fmtDuration(min: number | null): string {
  if (min === null || min <= 0) return "—"
  const h = Math.floor(min / 60)
  const m = min % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`
}

export function EventSummaryModal({ event, onClose, onEdit }: {
  event:   DetailEvent
  onClose: () => void
  onEdit?: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose])

  const isOpen = !event.to
  const reasonLabel    = event.reason    ? (REASON_LABELS[event.reason]      || event.reason)    : "—"
  const timeUsageLabel = event.timeUsage ? (TIME_USAGE_LABELS[event.timeUsage] || event.timeUsage) : "—"

  const rows: { l: string; v: string }[] = [
    { l: "Area",         v: event.areaName },
    { l: "Equipment",    v: event.equipmentName  || "—" },
    { l: "Department",   v: event.departmentName || "—" },
    { l: "Stop type",    v: event.isFullStop ? "Full Stop" : "Partial Stop" },
    { l: "Reason",       v: reasonLabel },
    { l: "Time usage",   v: timeUsageLabel },
    { l: "Start",        v: fmtDate(event.from) },
    { l: "End",          v: event.to ? fmtDate(event.to) : "Open / ongoing" },
    { l: "Duration",     v: fmtDuration(event.durationMinutes) },
    { l: "Logged by",    v: event.createdByName  || "—" },
  ]

  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 100,
          background: "rgba(25,28,26,0.45)", backdropFilter: "blur(3px)",
        }}
      />
      <div style={{
        position: "fixed", inset: 0, zIndex: 101,
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 24, pointerEvents: "none",
      }}>
        <div
          onClick={e => e.stopPropagation()}
          style={{
            pointerEvents: "auto",
            width: 460, maxWidth: "92vw", maxHeight: "90vh",
            background: C.surfaceContLowest,
            borderRadius: 16,
            border: `1px solid rgba(190,202,188,0.18)`,
            boxShadow: "0 24px 64px rgba(25,28,26,0.18)",
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            color: C.onSurface,
            display: "flex", flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* Header — matches the sidebar card style */}
          <div style={{ padding: "22px 22px 16px", borderBottom: `1px solid rgba(190,202,188,0.18)` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: C.primary }}>receipt_long</span>
                <h3 style={{ margin: 0, fontSize: 13, fontWeight: 800, color: C.onSurface, letterSpacing: "-0.01em" }}>Event Summary</h3>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                style={{
                  width: 28, height: 28, borderRadius: 8,
                  background: C.surfaceContLow, border: "none",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 14, color: C.onSurfaceVar }}>close</span>
              </button>
            </div>
            <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{
                fontSize: 9, fontWeight: 800, letterSpacing: "0.12em",
                color: C.outline, textTransform: "uppercase",
                fontFamily: "'IBM Plex Mono', monospace",
              }}>
                EVT-{String(event.id).padStart(4, "0")}
              </span>
            </div>
          </div>

          {/* Rows — same layout as the form's sidebar */}
          <div style={{ padding: "8px 22px 14px", overflowY: "auto" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {rows.map(r => (
                <div key={r.l} style={{
                  display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12,
                  padding: "8px 0",
                  borderBottom: "1px solid rgba(190,202,188,0.18)",
                }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: C.outline, textTransform: "uppercase", letterSpacing: "0.08em" }}>{r.l}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: C.onSurface, fontFamily: "'IBM Plex Mono', monospace", textAlign: "right" }}>{r.v}</span>
                </div>
              ))}
            </div>

            {event.description && (
              <div style={{ marginTop: 14 }}>
                <div style={{
                  fontSize: 11, fontWeight: 600, color: C.outline,
                  textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6,
                }}>Description</div>
                <div style={{
                  padding: "10px 12px",
                  background: C.surfaceContLow,
                  borderRadius: 10,
                  fontSize: 12, lineHeight: 1.55, color: C.onSurface,
                }}>
                  {event.description}
                </div>
              </div>
            )}

            {/* Status pill — mirrors the "Ready to submit" pill in the form */}
            <div style={{
              marginTop: 16, padding: "10px 12px",
              background: isOpen ? "rgba(122,82,0,0.06)" : "rgba(0,97,44,0.06)",
              borderRadius: 10,
              display: "flex", alignItems: "center", gap: 8,
            }}>
              <span style={{
                width: 8, height: 8, borderRadius: "50%",
                background: isOpen ? C.warning : C.primary,
                flexShrink: 0,
              }}/>
              <span style={{
                fontSize: 11, fontWeight: 700,
                color: isOpen ? C.warning : C.primary,
                textTransform: "uppercase", letterSpacing: "0.08em",
              }}>
                {isOpen ? "Open / ongoing" : "Closed"}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div style={{
            padding: "12px 22px",
            borderTop: `1px solid rgba(190,202,188,0.18)`,
            display: "flex", justifyContent: "flex-end", gap: 8,
          }}>
            <button onClick={onClose} style={btnGhost}>Close</button>
            {onEdit && (
              <button onClick={onEdit} style={btnPrimary}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>edit</span>
                Edit event
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

const btnPrimary: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 6,
  padding: "9px 16px", border: "none", borderRadius: 8,
  background: C.primary, color: C.white,
  fontSize: 12, fontWeight: 700, letterSpacing: "0.06em",
  textTransform: "uppercase", cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  boxShadow: "0 4px 14px rgba(0,97,44,0.22)",
}

const btnGhost: React.CSSProperties = {
  padding: "9px 16px",
  border: `1px solid rgba(190,202,188,0.5)`,
  borderRadius: 8,
  background: "transparent", color: C.onSurfaceVar,
  fontSize: 12, fontWeight: 700, letterSpacing: "0.06em",
  textTransform: "uppercase", cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}
