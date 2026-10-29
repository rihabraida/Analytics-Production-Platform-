"use client"

import { useState } from "react"

export type EventStatus =
  | "completed"
  | "urgent"
  | "unscheduled-maintenance"
  | "scheduled-maintenance"
  | "in-progress"
  | "waiting"
  | "idle"

export const STATUS_META: Record<EventStatus, {
  bg:    string
  text:  string
  dot:   string
  label: string
  icon:  string
  pulse?: boolean
}> = {
  "completed":               { bg: "rgba(0,97,44,0.10)",   text: "#00612c", dot: "#00612c", label: "Completed",         icon: "task_alt"          },
  "urgent":                  { bg: "#ffdad6",              text: "#93000a", dot: "#ba1a1a", label: "Urgent",            icon: "crisis_alert", pulse: true },
  "unscheduled-maintenance": { bg: "#ffe4c4",              text: "#7a4500", dot: "#cc6a00", label: "Unscheduled Maint.",icon: "build_circle"      },
  "scheduled-maintenance":   { bg: "#d6ecff",              text: "#0b4a85", dot: "#1976d2", label: "Scheduled Maint.",  icon: "schedule"          },
  "in-progress":             { bg: "#fff3cd",              text: "#7c4a00", dot: "#f59e0b", label: "In Progress",       icon: "pending"           },
  "waiting":                 { bg: "#e7e9e5",              text: "#3f493f", dot: "#6f7a6e", label: "Waiting",           icon: "hourglass_empty"   },
  "idle":                    { bg: "#e0f2f1",              text: "#1f5b58", dot: "#26a69a", label: "Idle",              icon: "pause_circle"      },
}

export interface DowntimeEvent {
  id:            string
  areaEquipment: string
  timeUsage:     string
  loggedBy:      string
  duration:      string
  status:        EventStatus
  startTime?:    string
  endTime?:      string
  description?:  string
}

interface Props {
  events:         DowntimeEvent[]
  onLogNew:       () => void
  onNewAnalysis?: () => void
  onView?:        (id: string) => void
  onEdit?:        (id: string) => void
  pageSize?:      number
}

export default function DowntimeTable({
  events, onLogNew, onNewAnalysis, onView, onEdit, pageSize = 10,
}: Props) {
  const [page, setPage] = useState(0)
  const totalPages = Math.max(1, Math.ceil(events.length / pageSize))
  const safePage = Math.min(page, totalPages - 1)
  const slice = events.slice(safePage * pageSize, safePage * pageSize + pageSize)

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 700, letterSpacing: "-0.03em" }}>Downtime Log</h2>
          <p style={{ margin: 0, fontSize: 13, color: "#3f493f" }}>
            Real-time tracking of asset availability and fault events.
            <span style={{ marginLeft: 8, color: "#6f7a6e", fontWeight: 500 }}>
              {events.length} event{events.length !== 1 ? "s" : ""}
            </span>
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onNewAnalysis} style={outlineSmBtn}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>analytics</span>
            New Analysis
          </button>
          <button onClick={onLogNew} style={primarySmBtn}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
            Log New Event
          </button>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: "#f2f4f1", borderRadius: 14, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "rgba(225,227,224,0.7)" }}>
              {["Area / Equipment", "Time Usage", "Logged By", "Duration", "Status", ""].map((col, i) => (
                <th key={i} style={{ padding: "12px 22px", textAlign: "left", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(63,73,63,0.6)", border: "none" }}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: "40px 22px", textAlign: "center", color: "#6f7a6e", fontSize: 13 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 28, color: "#becabc", display: "block", marginBottom: 6 }}>inbox</span>
                  No events match your filters.
                </td>
              </tr>
            )}
            {slice.map((ev, i) => {
              const sm = STATUS_META[ev.status]
              return (
                <tr
                  key={ev.id}
                  style={{ borderTop: i > 0 ? "1px solid rgba(190,202,188,0.2)" : "none", transition: "background 0.12s", cursor: "default" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.55)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  <td style={{ padding: "18px 22px" }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{ev.areaEquipment}</div>
                    {ev.startTime && (
                      <div style={{ fontSize: 11, color: "#6f7a6e", marginTop: 2, fontFamily: "'IBM Plex Mono', monospace" }}>
                        {new Date(ev.startTime).toLocaleString("en-US", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: "18px 22px", fontSize: 13, color: "#3f493f" }}>{ev.timeUsage}</td>
                  <td style={{ padding: "18px 22px", fontSize: 13, color: "#3f493f" }}>{ev.loggedBy}</td>
                  <td style={{ padding: "18px 22px", fontSize: 13, fontWeight: 600 }}>{ev.duration}</td>
                  <td style={{ padding: "18px 22px" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 999, background: sm.bg, color: sm.text, fontSize: 10, fontWeight: 700, letterSpacing: "0.04em" }}>
                      <span style={{
                        width: 6, height: 6, borderRadius: "50%", background: sm.dot,
                        animation: sm.pulse ? "downtime-pulse 1.4s infinite" : undefined,
                      }}/>
                      {sm.label}
                    </span>
                  </td>
                  <td style={{ padding: "12px 18px", textAlign: "right", whiteSpace: "nowrap" }}>
                    <button
                      onClick={() => onView?.(ev.id)}
                      title="View summary"
                      aria-label="View summary"
                      style={iconBtn}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,97,44,0.08)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16, color: "#00612c" }}>visibility</span>
                    </button>
                    <button
                      onClick={() => onEdit?.(ev.id)}
                      title="Edit event"
                      aria-label="Edit event"
                      style={iconBtn}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,97,44,0.08)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16, color: "#00612c" }}>edit</span>
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {events.length > pageSize && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 4px", fontSize: 12, color: "#3f493f",
        }}>
          <span style={{ fontWeight: 600 }}>
            Showing {safePage * pageSize + 1}–{Math.min(events.length, (safePage + 1) * pageSize)} of {events.length}
          </span>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={safePage === 0}
              style={{ ...pagerBtn, opacity: safePage === 0 ? 0.4 : 1, cursor: safePage === 0 ? "not-allowed" : "pointer" }}
              aria-label="Previous page"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>chevron_left</span>
            </button>
            {Array.from({ length: totalPages }).map((_, i) => {
              if (totalPages > 7 && i !== 0 && i !== totalPages - 1 && Math.abs(i - safePage) > 1) {
                if (i === 1 || i === totalPages - 2) {
                  return <span key={i} style={{ padding: "0 4px", color: "#6f7a6e" }}>…</span>
                }
                return null
              }
              const sel = i === safePage
              return (
                <button
                  key={i}
                  onClick={() => setPage(i)}
                  style={{
                    ...pagerBtn,
                    background: sel ? "#00612c" : "transparent",
                    color: sel ? "#fff" : "#3f493f",
                    fontWeight: sel ? 800 : 600,
                    minWidth: 30,
                  }}
                >
                  {i + 1}
                </button>
              )
            })}
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={safePage >= totalPages - 1}
              style={{ ...pagerBtn, opacity: safePage >= totalPages - 1 ? 0.4 : 1, cursor: safePage >= totalPages - 1 ? "not-allowed" : "pointer" }}
              aria-label="Next page"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>chevron_right</span>
            </button>
          </div>
        </div>
      )}

      <style>{`@keyframes downtime-pulse{0%,100%{opacity:1}50%{opacity:.35}}`}</style>
    </div>
  )
}

const outlineSmBtn: React.CSSProperties = { display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 8, border: "1px solid rgba(190,202,188,0.45)", background: "transparent", color: "#00612c", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif" }
const primarySmBtn: React.CSSProperties = { display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 8, border: "none", background: "#00612c", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", boxShadow: "0 2px 8px rgba(0,97,44,0.2)" }
const iconBtn: React.CSSProperties = {
  width: 32, height: 32, borderRadius: 8,
  border: "none", background: "transparent",
  display: "inline-flex", alignItems: "center", justifyContent: "center",
  cursor: "pointer", marginLeft: 4,
  transition: "background 0.12s",
}
const pagerBtn: React.CSSProperties = {
  height: 30, padding: "0 10px", borderRadius: 8, border: "none",
  background: "transparent", color: "#3f493f",
  fontSize: 12, fontWeight: 600, cursor: "pointer",
  display: "inline-flex", alignItems: "center", justifyContent: "center",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  transition: "background 0.12s",
}
