"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import TopBar from "@/components/layout/TopBar"
import StyledSelect from "@/components/ui/StyledSelect"
import StyledDateTime from "@/components/ui/StyledDateTime"
import {
  DowntimeReason,
  TimeUsage,
  REASON_LABELS,
  TIME_USAGE_LABELS,
  EMPTY_LOG_EVENT,
  type LogEventForm,
  type AreaOption,
  type EquipmentOption,
} from "@/components/dashboard/logEvent.types"

// ─────────────────────────────────────────────────────────────────────────────
// Design tokens — same palette as dashboard / production pages
// ─────────────────────────────────────────────────────────────────────────────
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
  primaryContainer:  "#1a7c3e",
  primaryFixed:      "#99f7ab",
  secondary:         "#166c36",
  error:             "#ba1a1a",
  errorContainer:    "#ffdad6",
  white:             "#ffffff",
}

// ─────────────────────────────────────────────────────────────────────────────
// API types (only what we need to load form options)
// ─────────────────────────────────────────────────────────────────────────────

interface ApiArea       { id: string; name: string }
interface ApiDepartment { id: string; name: string }
interface ApiEquipment  { id: string; name: string; areaId: string }

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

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

const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box",
  background: C.surfaceContLowest,
  border: "1px solid rgba(190,202,188,0.35)",
  borderRadius: 10,
  padding: "12px 14px",
  fontSize: 14, color: C.onSurface,
  outline: "none",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  transition: "box-shadow 0.15s, border-color 0.15s, background 0.15s",
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 10, fontWeight: 700,
  textTransform: "uppercase", letterSpacing: "0.12em",
  color: C.onSurfaceVar,
  marginBottom: 8,
}

function FocusTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const [focused, setFocused] = useState(false)
  return (
    <textarea
      {...props}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        ...inputStyle,
        resize: "vertical",
        minHeight: 110,
        lineHeight: 1.6,
        borderColor: focused ? C.primary : "rgba(190,202,188,0.35)",
        boxShadow: focused ? "0 0 0 3px rgba(0,97,44,0.08)" : "none",
      }}
    />
  )
}

const sectionHeader: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 10, marginBottom: 18,
}

const sectionTitle: React.CSSProperties = {
  fontSize: 15, fontWeight: 800, color: C.onSurface, letterSpacing: "-0.01em", margin: 0,
}

const sectionNumber: React.CSSProperties = {
  width: 26, height: 26, borderRadius: 8,
  background: "rgba(0,97,44,0.10)",
  color: C.primary,
  display: "flex", alignItems: "center", justifyContent: "center",
  fontSize: 12, fontWeight: 800, fontFamily: "'IBM Plex Mono', monospace",
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

// Convert ISO timestamp → datetime-local input value (local timezone, "YYYY-MM-DDTHH:mm").
function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return ""
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function LogbookNewPage() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const editId       = searchParams.get("id")
  const isEdit       = !!editId

  const [form, setForm] = useState<LogEventForm>(EMPTY_LOG_EVENT)

  const [areas,        setAreas]        = useState<AreaOption[]>([])
  const [departments,  setDepartments]  = useState<string[]>([])
  const [deptIdByName, setDeptIdByName] = useState<Record<string, string>>({})
  const [equipment,    setEquipment]    = useState<EquipmentOption[]>([])

  const [loading,    setLoading]    = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error,      setError]      = useState<string | null>(null)
  const [clock,      setClock]      = useState("")

  // Load form options + (when editing) the event we're editing
  useEffect(() => {
    const load = async () => {
      try {
        const [areasRes, deptsRes, eqRes, eventRes] = await Promise.all([
          fetch("/api/areas",       { cache: "no-store" }),
          fetch("/api/departments", { cache: "no-store" }),
          fetch("/api/equipment",   { cache: "no-store" }),
          editId ? fetch(`/api/events/${editId}`, { cache: "no-store" }) : Promise.resolve(null),
        ])
        if (!areasRes.ok || !deptsRes.ok || !eqRes.ok) throw new Error("Failed to load options")
        const areasData: ApiArea[]       = await areasRes.json()
        const deptsData: ApiDepartment[] = await deptsRes.json()
        const eqData:    ApiEquipment[]  = await eqRes.json()
        setAreas(areasData.map(a => ({ id: a.id, label: a.name, sub: "AREA" })))
        setDepartments(deptsData.map(d => d.name))
        setDeptIdByName(Object.fromEntries(deptsData.map(d => [d.name, d.id])))
        setEquipment(eqData.map(e => ({ id: e.id, label: e.name, areaId: e.areaId })))

        if (eventRes && eventRes.ok) {
          const ev = await eventRes.json()
          setForm({
            area:        ev.areaId       ? String(ev.areaId)       : "",
            department:  ev.departmentName || "",
            equipmentId: ev.equipmentId  ? String(ev.equipmentId)  : "",
            isFullStop:  !!ev.isFullStop,
            reason:      ev.reason       || "",
            timeUsage:   ev.timeUsage    || "",
            from:        isoToLocalInput(ev.from),
            to:          isoToLocalInput(ev.to),
            description: ev.description  || "",
          })
        } else if (editId && eventRes && !eventRes.ok) {
          setError("Couldn't load that event. It may have been deleted.")
        }
      } catch (err) {
        console.error("[LogbookNew] Failed to load options", err)
        setError("Couldn't load areas/equipment. Refresh to retry.")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [editId])

  // Live clock
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" }))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const set = <K extends keyof LogEventForm>(k: K, v: LogEventForm[K]) =>
    setForm(f => ({ ...f, [k]: v }))

  const areaEquipment = useMemo(
    () => form.area ? equipment.filter(eq => eq.areaId === form.area) : equipment,
    [equipment, form.area],
  )

  const isReady = !!(form.area && form.reason && form.timeUsage && form.from)

  const submit = async () => {
    if (!isReady || submitting) return
    setSubmitting(true)
    setError(null)
    const payload = {
      areaId:       Number(form.area),
      departmentId: form.department  ? Number(deptIdByName[form.department]) : null,
      equipmentId:  form.equipmentId ? Number(form.equipmentId)              : null,
      isFullStop:   form.isFullStop,
      reason:       form.reason   || undefined,
      timeUsage:    form.timeUsage || undefined,
      from:         new Date(form.from).toISOString(),
      to:           form.to ? new Date(form.to).toISOString() : null,
      description:  form.description || "",
    }
    try {
      const url    = isEdit ? `/api/events/${editId}` : "/api/events"
      const method = isEdit ? "PATCH"                : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      router.push("/dashboard")
    } catch (err) {
      console.error("[LogbookNew] Submit failed", err)
      setError("Couldn't save the event. Check your connection and try again.")
      setSubmitting(false)
    }
  }

  const cancel = () => router.push("/dashboard")

  const liveBadge = (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "5px 14px", background: C.surfaceCont, borderRadius: 999, fontSize: 11, fontWeight: 600, color: C.onSurfaceVar }}>
      <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: C.primary, display: "inline-block" }}/>
        {isEdit ? `EDIT EVT-${String(editId).padStart(4, "0")}` : "NEW EVENT"}
      </span>
      <span style={{ width: 1, height: 12, background: "rgba(190,202,188,0.4)" }}/>
      <span style={{ fontFamily: "monospace" }}>{clock}</span>
    </div>
  )

  // ───────────────────────────────────────────────────────────────────────────
  // Render
  // ───────────────────────────────────────────────────────────────────────────

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface, color: C.onSurface }}>
        <TopBar title="Operational Hub" badge={liveBadge}/>

        <main style={{ padding: "36px 40px", display: "flex", flexDirection: "column", gap: 28 }}>

          {/* ── Page header ── */}
          <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
            <div>
              <nav style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: C.onSurfaceVar, marginBottom: 10 }}>
                <button onClick={cancel} style={{ background: "transparent", border: "none", padding: 0, color: C.onSurfaceVar, fontSize: "inherit", fontWeight: "inherit", letterSpacing: "inherit", textTransform: "inherit", cursor: "pointer", fontFamily: "inherit" }}>
                  Dashboard
                </button>
                <Icon name="chevron_right" size={12} color={C.onSurfaceVar}/>
                <span>Logbook</span>
                <Icon name="chevron_right" size={12} color={C.onSurfaceVar}/>
                <span style={{ color: C.primary }}>{isEdit ? "Edit Event" : "New Event"}</span>
              </nav>
              <h1 style={{ margin: 0, fontSize: 30, fontWeight: 900, letterSpacing: "-0.04em", lineHeight: 1 }}>
                {isEdit ? "Edit Downtime Event" : "Log New Downtime Event"}
              </h1>
              <p style={{ margin: "8px 0 0", fontSize: 13, color: C.onSurfaceVar, maxWidth: 620 }}>
                {isEdit
                  ? "Update any field — set the end time, change the reason, attach equipment, refine the description, etc."
                  : "Record a downtime event into the operational logbook. Equipment and end time are optional — you can update them later as the event unfolds."}
              </p>
            </div>
            <button
              onClick={cancel}
              style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "10px 16px",
                background: "transparent",
                border: `1px solid rgba(190,202,188,0.5)`,
                borderRadius: 8,
                fontSize: 12, fontWeight: 700, color: C.onSurfaceVar,
                cursor: "pointer",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                textTransform: "uppercase", letterSpacing: "0.08em",
              }}
            >
              <Icon name="arrow_back" size={14} color={C.onSurfaceVar}/>
              Back to dashboard
            </button>
          </section>

          {/* ── Two-column layout: form + summary ── */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, alignItems: "start" }}>

            {/* ─── Form card (left) ─── */}
            <div style={{
              background: C.surfaceContLowest,
              borderRadius: 16,
              border: `1px solid rgba(190,202,188,0.18)`,
              padding: "32px 36px",
              display: "flex", flexDirection: "column", gap: 36,
            }}>

              {loading && (
                <div style={{ padding: "40px 0", textAlign: "center", fontSize: 13, color: C.outline }}>
                  Loading areas and equipment…
                </div>
              )}

              {!loading && (
                <>
                  {/* ── Section 1: Location & Equipment ── */}
                  <section>
                    <div style={sectionHeader}>
                      <div style={sectionNumber}>1</div>
                      <Icon name="location_on" size={20} color={C.primary}/>
                      <h3 style={sectionTitle}>Location & Equipment</h3>
                    </div>

                    {/* Areas as radio cards */}
                    <div style={{ marginBottom: 20 }}>
                      <label style={labelStyle}>
                        Area / Zone <span style={{ color: C.error, marginLeft: 2 }}>*</span>
                      </label>
                      {areas.length === 0 ? (
                        <div style={{ padding: 14, background: C.surfaceContLow, borderRadius: 10, fontSize: 12, color: C.outline }}>
                          No areas available.
                        </div>
                      ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 8 }}>
                          {areas.map(a => {
                            const sel = form.area === a.id
                            return (
                              <label
                                key={a.id}
                                style={{
                                  display: "flex", alignItems: "center", gap: 12,
                                  padding: "12px 14px", borderRadius: 12, cursor: "pointer",
                                  background: sel ? "rgba(0,97,44,0.05)" : C.surfaceContLow,
                                  border: `1px solid ${sel ? "rgba(0,97,44,0.32)" : "transparent"}`,
                                  transition: "all 0.15s",
                                }}
                              >
                                <div style={{
                                  width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                                  background: sel ? "rgba(0,97,44,0.12)" : C.surfaceContHigh,
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                }}>
                                  <Icon name="factory" size={17} color={sel ? C.primary : C.onSurfaceVar}/>
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontSize: 13, fontWeight: 700, color: C.onSurface, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.label}</div>
                                  <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.outline, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>{a.sub}</div>
                                </div>
                                <div style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${sel ? C.primary : C.outlineVar}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                  {sel && <div style={{ width: 9, height: 9, borderRadius: "50%", background: C.primary }}/>}
                                </div>
                                <input
                                  type="radio"
                                  name="log-area"
                                  checked={sel}
                                  onChange={() => { set("area", a.id); set("equipmentId", "") }}
                                  style={{ display: "none" }}
                                />
                              </label>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    {/* Equipment & Department */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                      <div>
                        <label style={labelStyle}>
                          Equipment ID
                          <span style={{ color: C.outline, marginLeft: 6, fontSize: 9, fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>(optional)</span>
                        </label>
                        <StyledSelect
                          value={form.equipmentId}
                          onChange={v => set("equipmentId", v)}
                          placeholder={form.area ? "Select equipment" : "Pick an area first"}
                          disabled={!form.area}
                          options={areaEquipment.map(eq => ({ value: eq.id, label: eq.label }))}
                          emptyText={form.area ? "No equipment in this area" : "Pick an area first"}
                        />
                        <div style={{ fontSize: 10, color: C.outline, marginTop: 5 }}>
                          Must be registered in asset management
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>
                          Department
                          <span style={{ color: C.outline, marginLeft: 6, fontSize: 9, fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>(optional)</span>
                        </label>
                        <StyledSelect
                          value={form.department}
                          onChange={v => set("department", v)}
                          placeholder="Select department"
                          options={departments.map(d => ({ value: d, label: d }))}
                        />
                      </div>
                    </div>
                  </section>

                  {/* ── Section 2: Downtime Details ── */}
                  <section>
                    <div style={sectionHeader}>
                      <div style={sectionNumber}>2</div>
                      <Icon name="running_with_errors" size={20} color={C.primary}/>
                      <h3 style={sectionTitle}>Downtime Details</h3>
                    </div>

                    {/* Stop type toggle */}
                    <div style={{ marginBottom: 20 }}>
                      <label style={labelStyle}>
                        Stop Type <span style={{ color: C.error, marginLeft: 2 }}>*</span>
                      </label>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        {([
                          { value: true,  icon: "crisis_alert",      label: "Full Stop",    desc: "Complete production halt" },
                          { value: false, icon: "slow_motion_video", label: "Partial Stop", desc: "Reduced capacity / degraded" },
                        ] as const).map(opt => {
                          const sel = form.isFullStop === opt.value
                          return (
                            <button
                              key={String(opt.value)}
                              type="button"
                              onClick={() => set("isFullStop", opt.value)}
                              style={{
                                display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 4,
                                padding: "14px 16px", borderRadius: 12, cursor: "pointer",
                                background: sel ? "rgba(0,97,44,0.05)" : C.surfaceContLow,
                                border: `2px solid ${sel ? C.primary : "transparent"}`,
                                color: sel ? C.primary : C.onSurfaceVar,
                                fontFamily: "'Plus Jakarta Sans', sans-serif",
                                textAlign: "left", transition: "all 0.15s",
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <Icon name={opt.icon} size={16} color={sel ? C.primary : C.onSurfaceVar}/>
                                <span style={{ fontSize: 13, fontWeight: 700 }}>{opt.label}</span>
                              </div>
                              <div style={{ fontSize: 11, color: sel ? "rgba(0,97,44,0.7)" : C.outline, fontWeight: 500 }}>
                                {opt.desc}
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Reason + Time Usage */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
                      <div>
                        <label style={labelStyle}>
                          Reason <span style={{ color: C.error, marginLeft: 2 }}>*</span>
                        </label>
                        <StyledSelect
                          value={form.reason}
                          onChange={v => set("reason", v as DowntimeReason)}
                          placeholder="Select root cause"
                          searchable={false}
                          options={Object.values(DowntimeReason).map(r => ({ value: r, label: REASON_LABELS[r] }))}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>
                          Time Usage <span style={{ color: C.error, marginLeft: 2 }}>*</span>
                        </label>
                        <StyledSelect
                          value={form.timeUsage}
                          onChange={v => set("timeUsage", v as TimeUsage)}
                          placeholder="Select category"
                          searchable={false}
                          options={Object.values(TimeUsage).map(t => ({ value: t, label: TIME_USAGE_LABELS[t] }))}
                        />
                      </div>
                    </div>

                    {/* Time range */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                      <div>
                        <label style={labelStyle}>
                          Start (from) <span style={{ color: C.error, marginLeft: 2 }}>*</span>
                        </label>
                        <StyledDateTime
                          value={form.from}
                          onChange={v => set("from", v)}
                          placeholder="Pick start time"
                          max={form.to || undefined}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>
                          End (to)
                          <span style={{ color: C.outline, marginLeft: 6, fontSize: 9, fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>(optional)</span>
                        </label>
                        <StyledDateTime
                          value={form.to}
                          onChange={v => set("to", v)}
                          placeholder="Open / ongoing"
                          min={form.from || undefined}
                        />
                      </div>
                    </div>
                  </section>

                  {/* ── Section 3: Description ── */}
                  <section>
                    <div style={sectionHeader}>
                      <div style={sectionNumber}>3</div>
                      <Icon name="description" size={20} color={C.primary}/>
                      <h3 style={sectionTitle}>Event Description</h3>
                    </div>
                    <label style={labelStyle}>
                      Notes
                      <span style={{ color: C.outline, marginLeft: 6, fontSize: 9, fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>(optional)</span>
                    </label>
                    <FocusTextarea
                      placeholder="Describe what happened, initial observations, actions taken…"
                      value={form.description}
                      onChange={e => set("description", e.target.value)}
                      rows={5}
                    />
                  </section>
                </>
              )}
            </div>

            {/* ─── Summary card (right) ─── */}
            <aside style={{
              position: "sticky", top: 24,
              display: "flex", flexDirection: "column", gap: 18,
            }}>
              <div style={{
                background: C.surfaceContLowest,
                borderRadius: 16,
                border: `1px solid rgba(190,202,188,0.18)`,
                padding: "22px 22px",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <Icon name="receipt_long" size={18} color={C.primary}/>
                  <h3 style={{ margin: 0, fontSize: 13, fontWeight: 800, color: C.onSurface, letterSpacing: "-0.01em" }}>Event Summary</h3>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  {[
                    { l: "Area",         v: areas.find(a => a.id === form.area)?.label || "—" },
                    { l: "Equipment",    v: equipment.find(e => e.id === form.equipmentId)?.label || "—" },
                    { l: "Department",   v: form.department || "—" },
                    { l: "Stop type",    v: form.isFullStop ? "Full Stop" : "Partial Stop" },
                    { l: "Reason",       v: form.reason ? REASON_LABELS[form.reason as DowntimeReason] : "—" },
                    { l: "Time usage",   v: form.timeUsage ? TIME_USAGE_LABELS[form.timeUsage as TimeUsage] : "—" },
                    { l: "Start",        v: form.from ? new Date(form.from).toLocaleString() : "Not set" },
                    { l: "End",          v: form.to   ? new Date(form.to).toLocaleString()   : "Open / ongoing" },
                  ].map(r => (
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

                <div style={{
                  marginTop: 16, padding: "10px 12px",
                  background: isReady ? "rgba(0,97,44,0.06)" : C.surfaceContLow,
                  borderRadius: 10,
                  display: "flex", alignItems: "center", gap: 8,
                }}>
                  <span style={{
                    width: 8, height: 8, borderRadius: "50%",
                    background: isReady ? C.primary : C.outlineVar,
                    flexShrink: 0,
                  }}/>
                  <span style={{ fontSize: 11, fontWeight: 700, color: isReady ? C.primary : C.outline, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    {isReady ? "Ready to submit" : "Fill required fields"}
                  </span>
                </div>
              </div>

              {/* Tips */}
              <div style={{
                background: C.surfaceContLow,
                borderRadius: 14, padding: "18px 20px",
                border: `1px solid rgba(190,202,188,0.18)`,
              }}>
                <div style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", color: C.primary, marginBottom: 10 }}>
                  Logging Tips
                </div>
                {[
                  { t: "Flexible Logging",   d: "Equipment ID and end time can be added later." },
                  { t: "Asset Tracking",     d: "Each event is linked to an area and (optionally) registered equipment." },
                  { t: "Shift Context",      d: "Events are auto-stamped to the active shift and operator." },
                ].map(b => (
                  <div key={b.t} style={{ display: "flex", gap: 9, marginBottom: 12 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.primary, marginTop: 6, flexShrink: 0 }}/>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 800, color: C.onSurface, textTransform: "uppercase", letterSpacing: "0.06em" }}>{b.t}</div>
                      <div style={{ fontSize: 11, color: C.onSurfaceVar, lineHeight: 1.5, marginTop: 2 }}>{b.d}</div>
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>

          {/* ── Footer action bar ── */}
          <div style={{
            background: C.surfaceContLowest,
            borderRadius: 16,
            border: `1px solid rgba(190,202,188,0.18)`,
            padding: "16px 24px",
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Icon name="info" size={16} color={C.primary}/>
              <span style={{ fontSize: 12, fontWeight: 500, color: C.onSurfaceVar }}>
                Required fields are marked with an asterisk. The event will be timestamped to your active shift.
              </span>
              {error && (
                <span style={{ fontSize: 12, fontWeight: 700, color: C.error, marginLeft: 6 }}>· {error}</span>
              )}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={cancel}
                disabled={submitting}
                style={{
                  padding: "10px 18px",
                  background: "transparent",
                  border: `1px solid rgba(190,202,188,0.5)`,
                  borderRadius: 8,
                  fontSize: 12, fontWeight: 700, color: C.onSurfaceVar,
                  cursor: submitting ? "not-allowed" : "pointer",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  textTransform: "uppercase", letterSpacing: "0.08em",
                }}
              >
                Cancel
              </button>
              <button
                onClick={submit}
                disabled={!isReady || submitting}
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "10px 22px",
                  background: !isReady || submitting ? C.surfaceContHigh : C.primary,
                  color:      !isReady || submitting ? C.outline           : C.white,
                  border: "none", borderRadius: 8,
                  fontSize: 12, fontWeight: 800,
                  cursor: !isReady || submitting ? "not-allowed" : "pointer",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  textTransform: "uppercase", letterSpacing: "0.08em",
                  boxShadow: !isReady || submitting ? "none" : "0 4px 16px rgba(0,97,44,0.25)",
                }}
              >
                <Icon name={submitting ? "progress_activity" : isEdit ? "save" : "add_task"} size={14} color={!isReady || submitting ? C.outline : C.white}/>
                {submitting ? "Saving…" : isEdit ? "Save Changes" : "Log Event"}
              </button>
            </div>
          </div>

        </main>
      </div>

      <style>{`
        .material-symbols-outlined{font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-smoothing:antialiased}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#becabc;border-radius:10px}
      `}</style>
    </>
  )
}
