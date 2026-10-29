"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import TopBar from "@/components/layout/TopBar"
import { useConfirm } from "@/components/ui/ConfirmDialog"

const C = {
  surface:           "#f8faf6",
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  surfaceCont:       "#edeeeb",
  surfaceContHigh:   "#e7e9e5",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  outlineVar:        "#becabc",
  primary:           "#00612c",
  warning:           "#7a5200",
  warningContainer:  "#ffddb3",
  error:             "#ba1a1a",
  errorContainer:    "#ffdad6",
  white:             "#ffffff",
}

interface ShiftEvent {
  id: string
  areaName: string
  equipmentName: string | null
  reason: string | null
  timeUsage: string | null
  status: "running" | "stopped" | "maintenance"
  from: string
  to: string | null
  durationMinutes: number | null
  description: string
  createdByName: string | null
}

interface ShiftDetail {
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
  events: ShiftEvent[]
  eventCount: number
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso)
  return `${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} · ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

function fmtDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })
}

function fmtDuration(mins: number | null): string {
  if (mins === null) return "Ongoing"
  if (mins < 60) return `${mins}m`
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
      fontVariationSettings: fill ? "'FILL' 1, 'wght' 400" : "'FILL' 0, 'wght' 300",
    }}>{name}</span>
  )
}

const STATUS_COLOR: Record<ShiftEvent["status"], string> = {
  running: "#15803d",
  maintenance: "#7a5200",
  stopped: "#ba1a1a",
}

export default function ShiftDetailPage() {
  const router = useRouter()
  const { confirm } = useConfirm()
  const params = useParams<{ id: string }>()
  const id = params?.id

  const [shift, setShift] = useState<ShiftDetail | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState("")
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`/api/shifts/${id}`, { cache: "no-store" })
        if (!res.ok) throw new Error(`Not found (${res.status})`)
        const data: ShiftDetail = await res.json()
        if (!cancelled) setShift(data)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load")
      } finally {
        if (!cancelled) setLoaded(true)
      }
    })()
    return () => { cancelled = true }
  }, [id])

  async function handleDelete() {
    if (!shift) return
    const ok = await confirm({
      title:        "Delete shift report",
      message:      "This will permanently remove the shift report.",
      confirmLabel: "Delete",
      tone:         "danger",
    })
    if (!ok) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/shifts/${shift.id}`, { method: "DELETE" })
      if (res.status !== 204) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.message || "Delete failed")
      }
      router.push("/logbook")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed")
      setDeleting(false)
    }
  }

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface, color: C.onSurface }}>
        <TopBar title="OCP Industrial Intelligence" />

        <main style={{ padding: "40px 48px", display: "flex", flexDirection: "column", gap: 24 }}>

          {!loaded && (
            <div style={{ padding: 60, textAlign: "center", color: C.outline, fontSize: 13 }}>Loading shift…</div>
          )}

          {loaded && (error || !shift) && (
            <div style={{ padding: 40, textAlign: "center" }}>
              <Icon name="error" size={36} color={C.error}/>
              <div style={{ marginTop: 8, fontSize: 14, color: C.error, fontWeight: 700 }}>{error || "Shift not found"}</div>
              <Link href="/logbook" style={{ display: "inline-block", marginTop: 14, color: C.primary, fontSize: 12, fontWeight: 700, textDecoration: "none" }}>← Back to logbook</Link>
            </div>
          )}

          {shift && (
            <>
              {/* Breadcrumb + actions */}
              <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
                <div>
                  <nav style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: C.onSurfaceVar, marginBottom: 10 }}>
                    <Link href="/logbook" style={{ color: C.onSurfaceVar, textDecoration: "none" }}>Logbook</Link>
                    <Icon name="chevron_right" size={12} color={C.onSurfaceVar}/>
                    <span style={{ color: C.primary }}>{fmtDate(shift.date)} · {shift.period}</span>
                  </nav>
                  <h1 style={{ margin: 0, fontSize: 30, fontWeight: 900, letterSpacing: "-0.04em", lineHeight: 1.05 }}>
                    {shift.areaName} <span style={{ color: C.outline, fontWeight: 700 }}>· {shift.period === "NIGHT" ? "Night" : "Day"} shift</span>
                  </h1>
                  <p style={{ margin: "8px 0 0", fontSize: 13, color: C.onSurfaceVar }}>
                    {fmtDateTime(shift.startAt)} → {fmtDateTime(shift.endAt)}
                    {shift.createdByName && <> · Filed by <strong>{shift.createdByName}</strong></>}
                  </p>
                </div>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "10px 16px",
                    background: "transparent",
                    border: `1px solid ${C.error}`,
                    borderRadius: 8,
                    fontSize: 12, fontWeight: 800,
                    color: C.error, cursor: deleting ? "not-allowed" : "pointer",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    textTransform: "uppercase", letterSpacing: "0.08em",
                    opacity: deleting ? 0.6 : 1,
                  }}
                >
                  <Icon name="delete" size={14} color={C.error}/>
                  {deleting ? "Deleting…" : "Delete"}
                </button>
              </section>

              {/* Summary */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 14 }}>
                {[
                  { label: "Period", value: shift.period, icon: shift.period === "NIGHT" ? "bedtime" : "wb_sunny" },
                  { label: "Area", value: shift.areaName, icon: "location_on" },
                  { label: "Events in window", value: String(shift.eventCount), icon: "report" },
                  { label: "Window", value: `${fmtDateTime(shift.startAt).split(" · ")[1]} → ${fmtDateTime(shift.endAt).split(" · ")[1]}`, icon: "schedule" },
                ].map(k => (
                  <div key={k.label} style={{ background: C.surfaceContLowest, borderRadius: 12, padding: "16px 18px", border: `1px solid rgba(190,202,188,0.14)` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                      <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline }}>{k.label}</span>
                      <Icon name={k.icon} size={15} color={C.primary}/>
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: C.onSurface, fontFamily: "'IBM Plex Mono', monospace" }}>
                      {k.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Notes + instructions */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div style={{ background: C.surfaceContLowest, borderRadius: 12, padding: "20px 22px", border: `1px solid rgba(190,202,188,0.14)` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <Icon name="sticky_note_2" size={16} color={C.primary}/>
                    <span style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", color: C.onSurface }}>Shift Notes</span>
                  </div>
                  <div style={{ fontSize: 13, lineHeight: 1.6, color: C.onSurfaceVar, whiteSpace: "pre-wrap", minHeight: 60 }}>
                    {shift.notes ? shift.notes : <span style={{ color: C.outlineVar, fontStyle: "italic" }}>No notes recorded.</span>}
                  </div>
                </div>
                <div style={{ background: C.surfaceContLowest, borderRadius: 12, padding: "20px 22px", border: `1px solid rgba(190,202,188,0.14)` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <Icon name="assignment_turned_in" size={16} color={C.primary}/>
                    <span style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", color: C.onSurface }}>Handover Instructions</span>
                  </div>
                  <div style={{ fontSize: 13, lineHeight: 1.6, color: C.onSurfaceVar, whiteSpace: "pre-wrap", minHeight: 60 }}>
                    {shift.instructions ? shift.instructions : <span style={{ color: C.outlineVar, fontStyle: "italic" }}>No instructions recorded.</span>}
                  </div>
                </div>
              </div>

              {/* Events */}
              <div style={{ background: C.surfaceContLowest, borderRadius: 16, border: `1px solid rgba(190,202,188,0.14)`, overflow: "hidden" }}>
                <div style={{ padding: "16px 24px", borderBottom: `1px solid rgba(190,202,188,0.14)`, background: C.surfaceContLow, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Icon name="report" size={16} color={C.primary}/>
                    <span style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em" }}>Events in this shift</span>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.outline }}>{shift.events.length} event{shift.events.length === 1 ? "" : "s"}</span>
                </div>

                {shift.events.length === 0 ? (
                  <div style={{ padding: "60px 20px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    <Icon name="check_circle" size={42} color={C.outlineVar}/>
                    <div style={{ fontSize: 13, fontWeight: 700, color: C.onSurfaceVar }}>No downtime events occurred during this shift.</div>
                  </div>
                ) : (
                  shift.events.map(ev => (
                    <Link
                      key={ev.id}
                      href={`/logbook?event=${ev.id}`}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "12px 200px 1fr 90px 90px",
                        gap: 18, alignItems: "center",
                        padding: "16px 24px",
                        borderBottom: `1px solid rgba(190,202,188,0.10)`,
                        textDecoration: "none",
                        color: C.onSurface,
                        transition: "background 0.15s",
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = C.surfaceContLow)}
                      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                    >
                      <span style={{ width: 8, height: 8, borderRadius: "50%", background: STATUS_COLOR[ev.status] }}/>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 800, fontFamily: "'IBM Plex Mono', monospace" }}>{fmtDateTime(ev.from)}</div>
                        <div style={{ fontSize: 10, color: C.outline, marginTop: 2, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 700 }}>{ev.equipmentName ?? "—"}</div>
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>
                          {ev.reason ?? "—"} <span style={{ color: C.outline, fontWeight: 500 }}>· {ev.timeUsage ?? "—"}</span>
                        </div>
                        {ev.description && (
                          <div style={{ fontSize: 11, color: C.onSurfaceVar, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 3 }}>
                            {ev.description}
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: C.outline, fontFamily: "'IBM Plex Mono', monospace" }}>{fmtDuration(ev.durationMinutes)}</div>
                      <Icon name="chevron_right" size={18} color={C.outline}/>
                    </Link>
                  ))
                )}
              </div>
            </>
          )}
        </main>
      </div>

      <style>{`
        .material-symbols-outlined{font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-smoothing:antialiased}
      `}</style>
    </>
  )
}
