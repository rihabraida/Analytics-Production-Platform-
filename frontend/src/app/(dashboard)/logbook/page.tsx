"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import TopBar from "@/components/layout/TopBar"
import DropdownSelect from "@/components/ui/DropdownSelect"

// Industrial shift-log control surface. Replaces the previous mock logbook +
// the standalone /shifts page.

const C = {
  surface:           "#f4f6f1",
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#eef0eb",
  surfaceCont:       "#e5e8e1",
  surfaceContHigh:   "#dbe0d6",
  onSurface:         "#161a16",
  onSurfaceVar:      "#3a443a",
  outline:           "#6f7a6e",
  outlineVar:        "#becabc",
  primary:           "#00612c",
  primaryDark:       "#04421f",
  primaryFixed:      "#a7f3d0",
  warning:           "#7a5200",
  warningContainer:  "#ffddb3",
  error:             "#ba1a1a",
  errorContainer:    "#ffdad6",
  night:             "#1e293b",
  nightSoft:         "rgba(15,23,42,0.08)",
  day:               "#b45309",
  daySoft:           "rgba(180,83,9,0.10)",
  white:             "#ffffff",
}

interface ShiftRow {
  id: string
  date: string
  period: "DAY" | "NIGHT"
  areaId: string
  areaName: string
  startAt: string
  endAt: string
  notes: string
  instructions: string
  createdByName: string | null
  createdAt: string
  eventCount: number
}

function fmtTime(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

function fmtDay(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
}

function fmtDayLong(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })
}

function shiftDuration(startAt: string, endAt: string): string {
  const a = new Date(startAt).getTime()
  const b = new Date(endAt).getTime()
  if (isNaN(a) || isNaN(b) || b <= a) return "—"
  const mins = Math.round((b - a) / 60000)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function Icon({ name, size = 18, color = "currentColor", fill = false }: {
  name: string; size?: number; color?: string; fill?: boolean
}) {
  return (
    <span className="material-symbols-outlined" style={{
      fontSize: size, color, lineHeight: 1, flexShrink: 0, display: "inline-block",
      fontVariationSettings: fill ? "'FILL' 1, 'wght' 500" : "'FILL' 0, 'wght' 400",
    }}>{name}</span>
  )
}

export default function LogbookPage() {
  const [shifts, setShifts] = useState<ShiftRow[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError]   = useState("")
  const [periodFilter, setPeriodFilter] = useState<"ALL" | "DAY" | "NIGHT">("ALL")
  const [areaFilter, setAreaFilter]     = useState<string>("ALL")
  const [search, setSearch]             = useState<string>("")

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch("/api/shifts", { cache: "no-store" })
        if (!res.ok) throw new Error(`Failed to load shift logs (${res.status})`)
        const data = await res.json()
        if (!cancelled) setShifts(Array.isArray(data) ? data : [])
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load")
      } finally {
        if (!cancelled) setLoaded(true)
      }
    })()
    return () => { cancelled = true }
  }, [])

  const areas = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of shifts) map.set(s.areaId, s.areaName)
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [shifts])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return shifts.filter(s =>
      (periodFilter === "ALL" || s.period === periodFilter) &&
      (areaFilter === "ALL" || s.areaId === areaFilter) &&
      (q === "" ||
        s.notes.toLowerCase().includes(q) ||
        s.instructions.toLowerCase().includes(q) ||
        (s.createdByName ?? "").toLowerCase().includes(q) ||
        s.areaName.toLowerCase().includes(q)),
    )
  }, [shifts, periodFilter, areaFilter, search])

  // Group by date for the timeline rendering.
  const grouped = useMemo(() => {
    const buckets = new Map<string, ShiftRow[]>()
    for (const s of filtered) {
      const arr = buckets.get(s.date) ?? []
      arr.push(s); buckets.set(s.date, arr)
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, rows]) => ({
        date,
        rows: rows.sort((a, b) => a.startAt.localeCompare(b.startAt)),
      }))
  }, [filtered])

  const totals = useMemo(() => ({
    total: shifts.length,
    day: shifts.filter(s => s.period === "DAY").length,
    night: shifts.filter(s => s.period === "NIGHT").length,
    events: shifts.reduce((acc, s) => acc + s.eventCount, 0),
  }), [shifts])

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface, color: C.onSurface }}>
        <TopBar title="OCP Industrial Intelligence" />

        <main style={{ padding: "36px 48px 48px", display: "flex", flexDirection: "column", gap: 24 }}>

          {/* ─── Industrial header ─────────────────────────────────────────── */}
          <section style={{
            position: "relative",
            background: `linear-gradient(135deg, ${C.primaryDark} 0%, ${C.primary} 60%, #0f6b32 100%)`,
            borderRadius: 18,
            padding: "28px 32px",
            color: C.white,
            overflow: "hidden",
          }}>
            <div style={{
              position: "absolute", inset: 0,
              backgroundImage: `linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)`,
              backgroundSize: "40px 40px",
              maskImage: "linear-gradient(120deg, rgba(0,0,0,0.7), transparent 70%)",
              pointerEvents: "none",
            }}/>
            <div style={{ position: "relative", display: "grid", gridTemplateColumns: "1fr auto", gap: 20, alignItems: "center" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: C.primaryFixed, animation: "pulse 2s ease-in-out infinite" }}/>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(255,255,255,0.7)" }}>
                    Operations Logbook · Live
                  </span>
                </div>
                <h1 style={{ margin: 0, fontSize: 32, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
                  Shift Logs &amp; Handovers
                </h1>
                <p style={{ margin: "8px 0 0", fontSize: 13, color: "rgba(255,255,255,0.7)", maxWidth: 540, lineHeight: 1.55 }}>
                  Every shift, every area. Operator notes, handover instructions, and the downtime
                  events that fell within each shift window — captured in a single industrial timeline.
                </p>
              </div>

              <Link
                href="/logbook/shift/new"
                style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  padding: "12px 20px",
                  background: C.white,
                  color: C.primaryDark,
                  border: "none", borderRadius: 10,
                  fontSize: 12, fontWeight: 800,
                  textDecoration: "none",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  textTransform: "uppercase", letterSpacing: "0.08em",
                  boxShadow: "0 6px 18px rgba(0,0,0,0.18)",
                }}
              >
                <Icon name="add" size={15} color={C.primaryDark}/>
                File a Shift Report
              </Link>
            </div>

            {/* Inline KPI strip */}
            <div style={{ position: "relative", marginTop: 22, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
              {[
                { label: "Total shifts", value: totals.total, icon: "history" },
                { label: "Day",          value: totals.day,   icon: "wb_sunny" },
                { label: "Night",        value: totals.night, icon: "bedtime" },
                { label: "Events logged", value: totals.events, icon: "report" },
              ].map(k => (
                <div key={k.label} style={{
                  background: "rgba(255,255,255,0.08)",
                  backdropFilter: "blur(4px)",
                  border: "1px solid rgba(255,255,255,0.10)",
                  borderRadius: 12,
                  padding: "12px 14px",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                }}>
                  <div>
                    <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.55)" }}>{k.label}</div>
                    <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>{k.value}</div>
                  </div>
                  <Icon name={k.icon} size={20} color="rgba(255,255,255,0.45)"/>
                </div>
              ))}
            </div>
          </section>

          {/* ─── Toolbar (filters + search) ─────────────────────────────────── */}
          <section style={{
            display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap",
            background: C.surfaceContLowest,
            border: `1px solid rgba(190,202,188,0.30)`,
            borderRadius: 12,
            padding: "10px 14px",
          }}>
            <div style={{ display: "flex", gap: 4, padding: 4, background: C.surfaceCont, borderRadius: 999 }}>
              {(["ALL", "DAY", "NIGHT"] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setPeriodFilter(p)}
                  style={{
                    padding: "6px 14px",
                    background: periodFilter === p ? C.white : "transparent",
                    color: periodFilter === p ? C.onSurface : C.onSurfaceVar,
                    border: "none", borderRadius: 999,
                    fontSize: 11, fontWeight: 800, letterSpacing: "0.08em",
                    cursor: "pointer",
                    boxShadow: periodFilter === p ? "0 1px 4px rgba(0,0,0,0.06)" : "none",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  {p}
                </button>
              ))}
            </div>

            {areas.length > 0 && (
              <DropdownSelect
                value={areaFilter}
                onChange={setAreaFilter}
                options={[
                  { value: "ALL", label: "All Areas" },
                  ...areas.map(a => ({ value: a.id, label: a.name })),
                ]}
                size="sm"
              />
            )}

            <div style={{ flex: 1, position: "relative" }}>
              <Icon name="search" size={16} color={C.outline}/>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search notes, operator, area…"
                style={{
                  width: "100%", boxSizing: "border-box",
                  padding: "9px 12px 9px 34px",
                  background: C.surfaceContLow,
                  border: "1px solid transparent",
                  borderRadius: 8,
                  fontSize: 12, fontWeight: 600,
                  color: C.onSurface,
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  outline: "none",
                }}
                onFocus={e => { e.currentTarget.style.borderColor = C.outlineVar; e.currentTarget.style.background = C.surfaceContLowest }}
                onBlur={e => { e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.background = C.surfaceContLow }}
              />
              <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", display: "flex" }}>
                <Icon name="search" size={14} color={C.outline}/>
              </span>
            </div>
          </section>

          {/* ─── Timeline ──────────────────────────────────────────────────── */}
          <section style={{ display: "flex", flexDirection: "column", gap: 18 }}>

            {!loaded && (
              <div style={{ padding: "60px 20px", textAlign: "center", color: C.outline, fontSize: 13, background: C.surfaceContLowest, borderRadius: 14 }}>
                Loading shift logs…
              </div>
            )}

            {loaded && error && (
              <div style={{
                padding: "32px 24px",
                background: C.errorContainer,
                color: C.error,
                borderRadius: 14,
                display: "flex", alignItems: "center", gap: 12,
              }}>
                <Icon name="error" size={22} color={C.error}/>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>Failed to load shift logs</div>
                  <div style={{ fontSize: 12, marginTop: 4 }}>{error}</div>
                </div>
              </div>
            )}

            {loaded && !error && filtered.length === 0 && (
              <div style={{
                padding: "60px 20px",
                background: C.surfaceContLowest,
                borderRadius: 14,
                border: `1px dashed rgba(190,202,188,0.5)`,
                display: "flex", flexDirection: "column", alignItems: "center", gap: 12, textAlign: "center",
              }}>
                <Icon name="inbox" size={42} color={C.outlineVar}/>
                <div style={{ fontSize: 14, fontWeight: 800, color: C.onSurfaceVar }}>No shift logs match your filters</div>
                <div style={{ fontSize: 12, color: C.outline, maxWidth: 380 }}>
                  Try removing a filter, or file the first report of the shift via the green button above.
                </div>
              </div>
            )}

            {grouped.map(group => (
              <div key={group.date} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {/* Day header */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, paddingLeft: 6 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: C.primary,
                    color: C.white,
                    display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center",
                    fontFamily: "'IBM Plex Mono', monospace", lineHeight: 1,
                  }}>
                    <span style={{ fontSize: 13, fontWeight: 900 }}>{new Date(group.date).getDate()}</span>
                    <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.08em", marginTop: 2 }}>
                      {new Date(group.date).toLocaleDateString("en-GB", { month: "short" }).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: "-0.01em" }}>
                      {fmtDayLong(group.date)}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: C.outline, marginTop: 2 }}>
                      {group.rows.length} shift{group.rows.length === 1 ? "" : "s"} · {group.rows.reduce((acc, r) => acc + r.eventCount, 0)} events
                    </div>
                  </div>
                </div>

                {/* Shift cards */}
                {group.rows.map(s => (
                  <ShiftCard key={s.id} shift={s} />
                ))}
              </div>
            ))}
          </section>

        </main>
      </div>

      <style>{`
        .material-symbols-outlined{font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-smoothing:antialiased}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.35}}
      `}</style>
    </>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// Shift card
// ────────────────────────────────────────────────────────────────────────────

function ShiftCard({ shift }: { shift: ShiftRow }) {
  const isNight = shift.period === "NIGHT"
  const accent = isNight ? C.night : C.day
  const accentSoft = isNight ? C.nightSoft : C.daySoft

  return (
    <Link
      href={`/logbook/shift/${shift.id}`}
      style={{
        position: "relative",
        display: "grid",
        gridTemplateColumns: "auto 1fr auto",
        gap: 22, alignItems: "stretch",
        background: C.surfaceContLowest,
        borderRadius: 14,
        border: `1px solid rgba(190,202,188,0.30)`,
        padding: "18px 20px 18px 24px",
        textDecoration: "none",
        color: C.onSurface,
        overflow: "hidden",
        transition: "transform 0.18s, box-shadow 0.18s, border-color 0.18s",
      }}
      onMouseEnter={e => {
        e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.06)"
        e.currentTarget.style.borderColor = "rgba(0,97,44,0.30)"
        e.currentTarget.style.transform = "translateY(-1px)"
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = "none"
        e.currentTarget.style.borderColor = "rgba(190,202,188,0.30)"
        e.currentTarget.style.transform = "translateY(0)"
      }}
    >
      {/* Left accent bar */}
      <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: accent }}/>

      {/* Period block */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, minWidth: 96 }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "5px 10px",
          background: accentSoft,
          borderRadius: 999,
          color: accent,
        }}>
          <Icon name={isNight ? "bedtime" : "wb_sunny"} size={12} color={accent} fill/>
          <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.12em" }}>{shift.period}</span>
        </div>
        <div style={{ fontSize: 18, fontWeight: 900, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "-0.02em" }}>
          {fmtTime(shift.startAt)}
        </div>
        <div style={{ fontSize: 9, fontWeight: 700, color: C.outline, letterSpacing: "0.1em" }}>
          → {fmtTime(shift.endAt)}
        </div>
        <div style={{
          marginTop: 2,
          fontSize: 9, fontWeight: 700, color: C.outline,
          letterSpacing: "0.08em", textTransform: "uppercase",
        }}>
          {shiftDuration(shift.startAt, shift.endAt)}
        </div>
      </div>

      {/* Body */}
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 800, color: C.onSurface, letterSpacing: "-0.01em" }}>
            <Icon name="location_on" size={14} color={C.primary} fill/>
            {shift.areaName}
          </div>
          {shift.createdByName && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, color: C.onSurfaceVar }}>
              <Icon name="person" size={12} color={C.outline}/>
              <span style={{ fontWeight: 700 }}>{shift.createdByName}</span>
            </div>
          )}
        </div>

        {shift.notes && (
          <div style={{
            fontSize: 12, color: C.onSurfaceVar, lineHeight: 1.55,
            display: "-webkit-box", WebkitBoxOrient: "vertical",
            WebkitLineClamp: 2, overflow: "hidden",
          }}>
            {shift.notes}
          </div>
        )}

        {!shift.notes && (
          <div style={{ fontSize: 12, color: C.outlineVar, fontStyle: "italic" }}>
            No shift notes recorded.
          </div>
        )}

        {shift.instructions && (
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "6px 12px",
            background: "rgba(180,83,9,0.06)",
            border: "1px solid rgba(180,83,9,0.18)",
            borderRadius: 8,
            fontSize: 11, color: C.warning, fontWeight: 700,
            width: "fit-content",
          }}>
            <Icon name="assignment_turned_in" size={12} color={C.warning} fill/>
            Handover note →
            <span style={{
              color: C.onSurface, fontWeight: 600,
              maxWidth: 320, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {shift.instructions}
            </span>
          </div>
        )}
      </div>

      {/* Trailing meta */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "space-between", gap: 10, minWidth: 110 }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "6px 12px",
          background: shift.eventCount > 0 ? "rgba(0,97,44,0.08)" : C.surfaceCont,
          color: shift.eventCount > 0 ? C.primary : C.outline,
          borderRadius: 8,
          fontSize: 11, fontWeight: 800, letterSpacing: "0.04em",
        }}>
          <Icon name="report" size={13} color={shift.eventCount > 0 ? C.primary : C.outline} fill={shift.eventCount > 0}/>
          {shift.eventCount} event{shift.eventCount === 1 ? "" : "s"}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700, color: C.outline }}>
          Open
          <Icon name="chevron_right" size={16} color={C.outline}/>
        </div>
      </div>
    </Link>
  )
}
