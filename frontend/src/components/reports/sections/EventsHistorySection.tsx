"use client"

import { useEffect, useState } from "react"
import Frame, { SectionBanner } from "./Frame"
import type { SectionProps } from "./types"

interface ApiEvent {
  id:              string
  areaName:        string
  equipmentName:   string | null
  isFullStop:      boolean
  reason:          string | null
  timeUsage:       string | null
  from:            string
  to:              string | null
  durationMinutes: number | null
  description:     string
}

const REASON_TO_TYPE: Record<string, string> = {
  BREAKDOWN:           "Mechanical",
  PLANNED_MAINTENANCE: "Mechanical",
  CHANGEOVER:          "Operations",
  QUALITY_ISSUE:       "Quality",
  WAITING_MATERIAL:    "Operations",
  WAITING_OPERATOR:    "Operations",
  NO_DEMAND:           "General",
  OTHER:               "General",
}

function fmtTime(iso: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}
function fmtDuration(min: number | null): string {
  if (!min || min <= 0) return "00:00"
  const h = Math.floor(min / 60), m = min % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}
function durationBg(min: number | null): string {
  if (!min) return "transparent"
  if (min >= 60) return "#ffcdd0"
  if (min >= 30) return "#ffe5d6"
  return "#fff3cd"
}

export default function EventsHistorySection({ ctx, onReady }: SectionProps) {
  const [events, setEvents] = useState<ApiEvent[] | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/events", { cache: "no-store" })
        const all: ApiEvent[] = res.ok ? await res.json() : []
        const startMs = ctx.rangeStart.getTime()
        const endMs   = ctx.rangeEnd.getTime()
        const inRange = all.filter(e => {
          const t = new Date(e.from).getTime()
          return t >= startMs && t <= endMs
        })
        setEvents(inRange)
      } finally {
        onReady()
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const date = new Date(ctx.report.rangeEnd).toLocaleDateString("fr-FR")
  const downtimeMin = (events ?? []).reduce((s, e) => s + (e.durationMinutes ?? 0), 0)
  const periodHours = Math.max(0.01, (ctx.rangeEnd.getTime() - ctx.rangeStart.getTime()) / 3_600_000)
  const downtimeH = downtimeMin / 60
  const runningH  = Math.max(0, periodHours - downtimeH)

  return (
    <Frame title={`Daily Report ${ctx.report.site || "BBP"} :${date}`} date={date}>
      <SectionBanner>History of Events</SectionBanner>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
        {events === null ? (
          <div style={{ textAlign: "center", padding: 40, color: "#6f7a6e" }}>Loading events…</div>
        ) : (
          <table style={{
            width: "100%", borderCollapse: "collapse",
            fontSize: 11, background: "#fff",
            height: "100%",
          }}>
            <colgroup>
              <col style={{ width: "11%" }}/>
              <col style={{ width: "19%" }}/>
              <col style={{ width: "30%" }}/>
              <col style={{ width: "11%" }}/>
              <col style={{ width: "10%" }}/>
              <col style={{ width: "10%" }}/>
              <col style={{ width: "9%" }}/>
            </colgroup>
            <thead>
              <tr>
                {["Area", "Equipment TAG", "Problem description", "Type", "Time of occurrence", "Time of closure", "Duration"].map(h => (
                  <th key={h} style={th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {events.length === 0 && (
                <tr><td colSpan={7} style={{ padding: 40, textAlign: "center", color: "#6f7a6e" }}>No events in the selected period.</td></tr>
              )}
              {events.slice(0, MAX_ROWS).map((e) => (
                <tr key={e.id}>
                  <td style={tdArea}>{e.areaName?.toUpperCase()}</td>
                  <td style={td}>{e.equipmentName || "—"}</td>
                  <td style={tdLeft}>{e.description || "—"}</td>
                  <td style={td}>{e.reason ? REASON_TO_TYPE[e.reason] || "Operations" : "—"}</td>
                  <td style={tdTime}>{fmtTime(e.from)}</td>
                  <td style={tdTime}>{fmtTime(e.to)}</td>
                  <td style={{
                    ...tdTime,
                    background: durationBg(e.durationMinutes),
                    fontWeight: 800,
                    color: e.durationMinutes && e.durationMinutes >= 60 ? "#93000a" : "#1b1c1c",
                  }}>{fmtDuration(e.durationMinutes)}</td>
                </tr>
              ))}
              {/* Filler row so the table always fills the page height */}
              <tr style={{ height: "100%" }}>
                <td colSpan={7} style={{ border: "1px solid #1b1c1c", background: "#fff" }}/>
              </tr>
              {/* Summary footer row attached to bottom of table */}
              <tr>
                <td colSpan={7} style={{
                  padding: "10px 14px",
                  border: "1px solid #1b1c1c",
                  background: "#fafbf6",
                }}>
                  <div style={{
                    display: "flex", justifyContent: "space-around", alignItems: "center",
                  }}>
                    <SummaryStat label="Shift duration"  value={`${periodHours.toFixed(2)} h`} color="#0d2e6e"/>
                    <SummaryStat label="Down time"       value={`${downtimeH.toFixed(1)} h`}    color="#e2823b"/>
                    <SummaryStat label="Running Hours"   value={`${runningH.toFixed(2)} h`}     color="#0d2e6e"/>
                  </div>
                  {events.length > MAX_ROWS && (
                    <div style={{ marginTop: 6, textAlign: "right", fontSize: 9, color: "#6f7a6e" }}>
                      + {events.length - MAX_ROWS} more events not shown
                    </div>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </Frame>
  )
}

const MAX_ROWS = 11

function SummaryStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
      <span style={{ fontSize: 18, fontWeight: 800, color, letterSpacing: "-0.01em" }}>
        {label}:
      </span>
      <span style={{ fontSize: 24, fontWeight: 900, color, letterSpacing: "-0.02em" }}>
        {value}
      </span>
    </div>
  )
}

const th: React.CSSProperties = {
  background: "#f3cfa8",
  color: "#1b1c1c",
  textAlign: "center",
  padding: "9px 8px",
  fontSize: 11, fontWeight: 800,
  border: "1px solid #1b1c1c",
}
const td: React.CSSProperties = {
  background: "#fff",
  color: "#1b1c1c",
  textAlign: "center",
  padding: "8px 8px",
  fontSize: 11,
  border: "1px solid #1b1c1c",
}
const tdLeft: React.CSSProperties = {
  ...td,
  textAlign: "left",
}
const tdArea: React.CSSProperties = {
  ...td,
  fontWeight: 700,
  letterSpacing: "0.01em",
}
const tdTime: React.CSSProperties = {
  ...td,
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}
