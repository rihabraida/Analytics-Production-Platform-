"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import TopBar from "@/components/layout/TopBar"
import DowntimeTable, { DowntimeEvent, type EventStatus } from "@/components/dashboard/DowntimeTable"
import TimeUsageChart from "@/components/dashboard/TimeUsageChart"
import { EventSummaryModal, type DetailEvent } from "@/components/dashboard/EventModals"
import EventFilters, { EMPTY_FILTERS, type EventFiltersValue } from "@/components/dashboard/EventFilters"
import { deriveEventStatus } from "@/components/dashboard/eventStatus"

// ── Types ──────────────────────────────────────────────────────────────────────

interface ApiEvent {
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

// ── Helpers ────────────────────────────────────────────────────────────────────

const SHIFT_MINUTES = 480

function fmtEnum(v: string | null | undefined) {
  if (!v) return "—"
  return v.toLowerCase().split("_").map(p => p[0].toUpperCase() + p.slice(1)).join(" ")
}

function fmtDuration(min: number | null) {
  if (!min || min <= 0) return "—"
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${h}h ${String(m).padStart(2, "0")}m`
}

function fmtTimeLoss(min: number) {
  if (min === 0) return "0m"
  const h = Math.floor(min / 60)
  const m = min % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`
}

function mapEvent(ev: ApiEvent): DowntimeEvent {
  const label = ev.equipmentName ? `${ev.areaName} / ${ev.equipmentName}` : ev.areaName
  return {
    id:            ev.id,
    areaEquipment: label,
    timeUsage:     fmtEnum(ev.timeUsage),
    loggedBy:      ev.createdByName ?? ev.departmentName ?? "—",
    duration:      fmtDuration(ev.durationMinutes),
    status:        deriveEventStatus(ev),
    startTime:     ev.from,
    endTime:       ev.to ?? undefined,
    description:   ev.description,
  }
}

function useClock() {
  const [t, setT] = useState("")
  useEffect(() => {
    const tick = () =>
      setT(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" }))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return t
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function DashboardV2Page() {
  const router = useRouter()
  const [apiEvents, setApiEvents] = useState<ApiEvent[]>([])
  const [events,    setEvents]    = useState<DowntimeEvent[]>([])
  const [viewId,    setViewId]    = useState<string | null>(null)
  const [filters,   setFilters]   = useState<EventFiltersValue>(EMPTY_FILTERS)
  const time = useClock()

  const goToNewEvent  = ()              => router.push("/logbook/new")
  const goToEditEvent = (id: string)    => router.push(`/logbook/new?id=${encodeURIComponent(id)}`)

  const load = async () => {
    try {
      const eventsRes = await fetch("/api/events", { cache: "no-store" })
      if (!eventsRes.ok) throw new Error()
      const evData: ApiEvent[] = await eventsRes.json()
      setApiEvents(evData)
      setEvents(evData.map(mapEvent))
    } catch (err) {
      console.error("[DashboardV2] Failed to load data", err)
    }
  }

  // ── Load ───────────────────────────────────────────────────────────────────

  useEffect(() => {
    load()
  }, [])

  const detailFor = (id: string | null): DetailEvent | null => {
    if (!id) return null
    const ev = apiEvents.find(e => e.id === id)
    if (!ev) return null
    return {
      id: ev.id,
      areaName: ev.areaName,
      departmentName: ev.departmentName,
      equipmentName: ev.equipmentName,
      createdByName: ev.createdByName,
      isFullStop: ev.isFullStop,
      reason: ev.reason,
      timeUsage: ev.timeUsage,
      from: ev.from,
      to: ev.to,
      durationMinutes: ev.durationMinutes,
      description: ev.description,
    }
  }

  const viewEvent = detailFor(viewId)

  // ── Filter / status counts ────────────────────────────────────────────────

  const statusCounts = useMemo(() => {
    const counts: Partial<Record<EventStatus, number>> = {}
    for (const ev of events) {
      counts[ev.status] = (counts[ev.status] ?? 0) + 1
    }
    return counts
  }, [events])

  const filteredEvents = useMemo(() => {
    const q = filters.search.trim().toLowerCase()
    const fromMs = filters.fromDate ? new Date(`${filters.fromDate}T00:00:00`).getTime() : null
    const toMs   = filters.toDate   ? new Date(`${filters.toDate}T23:59:59.999`).getTime() : null

    return events.filter(ev => {
      if (filters.statuses.size > 0 && !filters.statuses.has(ev.status)) return false

      if (filters.timeUsages.size > 0) {
        const apiEv = apiEvents.find(a => a.id === ev.id)
        const tu = apiEv?.timeUsage
        if (!tu || !filters.timeUsages.has(tu)) return false
      }

      if (fromMs !== null && ev.startTime && new Date(ev.startTime).getTime() < fromMs) return false
      if (toMs   !== null && ev.startTime && new Date(ev.startTime).getTime() > toMs)   return false

      if (q) {
        const hay = [ev.areaEquipment, ev.timeUsage, ev.loggedBy, ev.description ?? ""].join(" ").toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [events, apiEvents, filters])

  // ── KPIs (computed from real events) ──────────────────────────────────────

  const kpis = useMemo(() => {
    const unplannedMin = apiEvents
      .filter(e => e.timeUsage === "UNPLANNED_DOWNTIME")
      .reduce((s, e) => s + (e.durationMinutes ?? 0), 0)
    const timeLossMin = apiEvents
      .filter(e => e.timeUsage === "UNPLANNED_DOWNTIME" || e.timeUsage === "IDLE")
      .reduce((s, e) => s + (e.durationMinutes ?? 0), 0)
    const activeCount  = apiEvents.filter(e => !e.to).length
    const fullStops    = apiEvents.filter(e => e.isFullStop).length
    const availability = apiEvents.length === 0
      ? null
      : Math.max(0, Math.min(100, ((SHIFT_MINUTES - unplannedMin) / SHIFT_MINUTES) * 100))
    return { availability, timeLossMin, activeCount, fullStops, total: apiEvents.length }
  }, [apiEvents])

  // ── Time usage data for chart ──────────────────────────────────────────────

  const timeUsageData = useMemo(() => {
    const map: Record<string, number> = {}
    for (const e of apiEvents) {
      if (e.timeUsage && e.durationMinutes) {
        map[e.timeUsage] = (map[e.timeUsage] ?? 0) + e.durationMinutes
      }
    }
    return Object.entries(map).map(([category, minutes]) => ({ category, minutes }))
  }, [apiEvents])

  // ── Active events (no end time) ────────────────────────────────────────────

  const activeEvents = useMemo(() => apiEvents.filter(e => !e.to), [apiEvents])

  // ── Shift badge ────────────────────────────────────────────────────────────

  const shiftBadge = (
    <div style={{
      display: "flex", alignItems: "center", gap: 12,
      padding: "5px 14px", background: "#edeeeb", borderRadius: 999,
      fontSize: 11, fontWeight: 600, color: "#3f493f",
    }}>
      <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{
          width: 7, height: 7, borderRadius: "50%",
          background: "#00612c", display: "inline-block",
        }} />
        SHIFT 02
      </span>
      <span style={{ width: 1, height: 12, background: "rgba(190,202,188,0.4)" }} />
      <span style={{ fontFamily: "monospace" }}>{time}</span>
    </div>
  )

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: "#f8faf6", color: "#191c1a" }}>

        {/* TopBar */}
        <TopBar title="Operational Hub" badge={shiftBadge} />

        <main style={{ padding: "36px 40px", display: "flex", flexDirection: "column", gap: 32 }}>

          {/* ── Page header ──────────────────────────────────────────────── */}
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            <div>
              {/* <div style={{
                fontSize: 11, fontWeight: 700, textTransform: "uppercase",
                letterSpacing: "0.12em", color: "#00612c", marginBottom: 7,
              }}>
                Jorf Lasfar · Zone Flotation A
              </div> */}
              <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 }}>
                Operational Hub
              </h1>
              <p style={{ margin: "7px 0 0", fontSize: 13, color: "#6f7a6e" }}>
                Real-time shift monitoring ·{" "}
                {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
              </p>
            </div>

            <button
              onClick={goToNewEvent}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,97,44,0.36)")}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = "0 4px 14px rgba(0,97,44,0.24)")}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "12px 24px", borderRadius: 12, border: "none",
                background: "#00612c", color: "#fff",
                fontSize: 14, fontWeight: 700, cursor: "pointer",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                boxShadow: "0 4px 14px rgba(0,97,44,0.24)",
                letterSpacing: "-0.01em",
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add_circle</span>
              Log New Event
            </button>
          </div>

          {/* ── KPI row ──────────────────────────────────────────────────── */}
          <section style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>

            {/* Shift Availability */}
            <div
              style={kpiCard}
              onMouseEnter={e => (e.currentTarget.style.background = "#fff")}
              onMouseLeave={e => (e.currentTarget.style.background = "#f2f4f1")}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                <span style={kpiLabel}>Shift Availability</span>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: "rgba(0,97,44,0.22)" }}>timer</span>
              </div>
              <div style={{
                fontSize: 36, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, marginBottom: 8,
                color: kpis.availability !== null && kpis.availability < 90 ? "#ba1a1a" : "#191c1a",
              }}>
                {kpis.availability !== null ? `${kpis.availability.toFixed(1)}%` : "—"}
              </div>
              {kpis.availability !== null && (
                <div style={{ height: 4, background: "#e1e3e0", borderRadius: 999, overflow: "hidden", marginBottom: 8 }}>
                  <div style={{
                    height: "100%", width: `${kpis.availability}%`,
                    background: kpis.availability >= 90 ? "#10b981" : "#ba1a1a",
                    borderRadius: 999, transition: "width 0.6s ease",
                  }} />
                </div>
              )}
              <span style={{ fontSize: 11, fontWeight: 600, color: kpis.availability !== null && kpis.availability < 90 ? "#ba1a1a" : "#00612c" }}>
                {kpis.availability !== null
                  ? kpis.availability >= 90 ? "Target achieved" : "Below 90% target"
                  : "No data yet"}
              </span>
            </div>

            {/* Active Events */}
            <div
              style={kpiCard}
              onMouseEnter={e => (e.currentTarget.style.background = "#fff")}
              onMouseLeave={e => (e.currentTarget.style.background = "#f2f4f1")}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                <span style={kpiLabel}>Active Events</span>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: kpis.activeCount > 0 ? "rgba(186,26,26,0.3)" : "rgba(0,97,44,0.22)" }}>
                  warning
                </span>
              </div>
              <div style={{
                fontSize: 36, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, marginBottom: 8,
                color: kpis.activeCount > 0 ? "#ba1a1a" : "#191c1a",
              }}>
                {String(kpis.activeCount).padStart(2, "0")}
              </div>
              <span style={{ fontSize: 11, fontWeight: 600, color: kpis.activeCount > 0 ? "#ba1a1a" : "#6f7a6e" }}>
                {kpis.activeCount > 0
                  ? `${kpis.fullStops} full stop${kpis.fullStops !== 1 ? "s" : ""}`
                  : "All systems nominal"}
              </span>
            </div>

            {/* Time Loss */}
            <div
              style={kpiCard}
              onMouseEnter={e => (e.currentTarget.style.background = "#fff")}
              onMouseLeave={e => (e.currentTarget.style.background = "#f2f4f1")}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                <span style={kpiLabel}>Time Loss</span>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: "rgba(0,97,44,0.22)" }}>schedule</span>
              </div>
              <div style={{ fontSize: 36, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, marginBottom: 8, color: "#191c1a" }}>
                {fmtTimeLoss(kpis.timeLossMin)}
              </div>
              <span style={{ fontSize: 11, fontWeight: 600, color: "#6f7a6e" }}>
                Unplanned &amp; idle time
              </span>
            </div>

            {/* Events This Shift */}
            <div
              style={kpiCard}
              onMouseEnter={e => (e.currentTarget.style.background = "#fff")}
              onMouseLeave={e => (e.currentTarget.style.background = "#f2f4f1")}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                <span style={kpiLabel}>Events This Shift</span>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: "rgba(0,97,44,0.22)" }}>event_note</span>
              </div>
              <div style={{ fontSize: 36, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, marginBottom: 8, color: "#191c1a" }}>
                {String(kpis.total).padStart(2, "0")}
              </div>
              <span style={{ fontSize: 11, fontWeight: 600, color: "#6f7a6e" }}>
                {kpis.fullStops} full · {kpis.total - kpis.fullStops} partial
              </span>
            </div>

          </section>

          {/* ── Bento: table + side panel ─────────────────────────────────── */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, alignItems: "start" }}>

            {/* Left: filters + downtime table */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <EventFilters value={filters} onChange={setFilters} counts={statusCounts}/>
              <DowntimeTable
                events={filteredEvents}
                onLogNew={goToNewEvent}
                onView={setViewId}
                onEdit={goToEditEvent}
              />
            </div>

            {/* Right: side panel */}
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

              {/* Time Usage Breakdown */}
              <div style={sideCard}>
                <div style={{ marginBottom: 18 }}>
                  <h3 style={sideCardTitle}>Time Usage Breakdown</h3>
                  <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6f7a6e" }}>
                    Current shift · 8h window
                  </p>
                </div>
                <TimeUsageChart data={timeUsageData} />
              </div>

              {/* Active Right Now */}
              <div style={sideCard}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                  <h3 style={sideCardTitle}>Active Right Now</h3>
                  {kpis.activeCount > 0 && (
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 5,
                      padding: "3px 10px", borderRadius: 999,
                      background: "#ffdad6", color: "#93000a",
                      fontSize: 10, fontWeight: 700,
                    }}>
                      <span style={{
                        width: 5, height: 5, borderRadius: "50%",
                        background: "#ba1a1a", display: "inline-block",
                        animation: "pulse 1.5s infinite",
                      }} />
                      {kpis.activeCount} LIVE
                    </span>
                  )}
                </div>

                {activeEvents.length === 0 ? (
                  <div style={{
                    display: "flex", flexDirection: "column", alignItems: "center",
                    justifyContent: "center", padding: "28px 0", gap: 8,
                  }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 32, color: "#10b981", opacity: 0.65 }}>
                      check_circle
                    </span>
                    <span style={{ fontSize: 13, color: "#6f7a6e" }}>No active events</span>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {activeEvents.slice(0, 4).map((ev, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex", alignItems: "center", gap: 10,
                          padding: "10px 12px", borderRadius: 10,
                          background: "#f8faf6", border: "1px solid rgba(190,202,188,0.3)",
                        }}
                      >
                        <span style={{
                          width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                          background: ev.isFullStop ? "#ba1a1a" : "#f59e0b",
                          display: "inline-block", animation: "pulse 1.5s infinite",
                        }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontSize: 12, fontWeight: 600, color: "#191c1a",
                            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                          }}>
                            {ev.areaName}{ev.equipmentName ? ` / ${ev.equipmentName}` : ""}
                          </div>
                          <div style={{ fontSize: 10, color: "#6f7a6e", marginTop: 2 }}>
                            {fmtEnum(ev.timeUsage)} · since{" "}
                            {new Date(ev.from).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                          </div>
                        </div>
                        <span style={{
                          padding: "2px 8px", borderRadius: 6, flexShrink: 0,
                          background: ev.isFullStop ? "#ffdad6" : "#fff3cd",
                          color: ev.isFullStop ? "#93000a" : "#7c4a00",
                          fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em",
                        }}>
                          {ev.isFullStop ? "FULL" : "PARTIAL"}
                        </span>
                      </div>
                    ))}
                    {activeEvents.length > 4 && (
                      <p style={{ textAlign: "center", fontSize: 11, color: "#6f7a6e", margin: "4px 0 0" }}>
                        +{activeEvents.length - 4} more
                      </p>
                    )}
                  </div>
                )}
              </div>

            </div>
          </div>

        </main>
      </div>

      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}`}</style>

      {viewEvent && (
        <EventSummaryModal
          event={viewEvent}
          onClose={() => setViewId(null)}
          onEdit={() => { goToEditEvent(viewEvent.id) }}
        />
      )}
    </>
  )
}

// ── Style tokens ──────────────────────────────────────────────────────────────

const kpiCard: React.CSSProperties = {
  background: "#f2f4f1", padding: "22px 24px", borderRadius: 14,
  display: "flex", flexDirection: "column", cursor: "default",
  transition: "background 0.2s",
}

const kpiLabel: React.CSSProperties = {
  fontSize: 10, fontWeight: 900, textTransform: "uppercase",
  letterSpacing: "0.12em", color: "#3f493f",
}

const sideCard: React.CSSProperties = {
  background: "#f2f4f1", borderRadius: 14, padding: "22px",
}

const sideCardTitle: React.CSSProperties = {
  margin: 0, fontSize: 14, fontWeight: 700,
  letterSpacing: "-0.02em", color: "#191c1a",
}
