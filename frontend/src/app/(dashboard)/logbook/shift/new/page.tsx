"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import TopBar from "@/components/layout/TopBar"
import StyledSelect from "@/components/ui/StyledSelect"
import StyledDateTime from "@/components/ui/StyledDateTime"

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
  error:             "#ba1a1a",
  errorContainer:    "#ffdad6",
  white:             "#ffffff",
}

interface ApiArea { id: string; name: string }

type Period = "DAY" | "NIGHT"

function todayStr(): string {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

function defaultWindow(date: string, period: Period): { startAt: string; endAt: string } {
  // DAY: 06:00 → 18:00 (same day). NIGHT: 18:00 → 06:00 (next day).
  if (period === "DAY") {
    return { startAt: `${date}T06:00`, endAt: `${date}T18:00` }
  }
  const next = new Date(date + "T00:00:00")
  next.setDate(next.getDate() + 1)
  const yyyy = next.getFullYear()
  const mm = String(next.getMonth() + 1).padStart(2, "0")
  const dd = String(next.getDate()).padStart(2, "0")
  return { startAt: `${date}T18:00`, endAt: `${yyyy}-${mm}-${dd}T06:00` }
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

export default function NewShiftPage() {
  const router = useRouter()
  const { data: session } = useSession()

  const [areas, setAreas] = useState<ApiArea[]>([])
  const [date, setDate] = useState<string>(todayStr())
  const [period, setPeriod] = useState<Period>("DAY")
  const [areaId, setAreaId] = useState<string>("")
  const initialWindow = defaultWindow(todayStr(), "DAY")
  const [startAt, setStartAt] = useState<string>(initialWindow.startAt)
  const [endAt, setEndAt] = useState<string>(initialWindow.endAt)
  const [notes, setNotes] = useState<string>("")
  const [instructions, setInstructions] = useState<string>("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch("/api/areas", { cache: "no-store" })
        const data = await res.json()
        if (!cancelled && Array.isArray(data)) setAreas(data)
      } catch (err) {
        console.error("[shifts] areas load failed", err)
      }
    })()
    return () => { cancelled = true }
  }, [])

  const userName = session?.user?.firstName ?? session?.user?.email ?? "current user"

  function applyDefaults(nextDate: string, nextPeriod: Period) {
    const w = defaultWindow(nextDate, nextPeriod)
    setStartAt(w.startAt)
    setEndAt(w.endAt)
  }

  const durationLabel = useMemo(() => {
    if (!startAt || !endAt) return "—"
    const a = new Date(startAt).getTime()
    const b = new Date(endAt).getTime()
    if (isNaN(a) || isNaN(b) || b <= a) return "Invalid window"
    const mins = Math.round((b - a) / 60000)
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m === 0 ? `${h}h` : `${h}h ${m}m`
  }, [startAt, endAt])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return

    if (!areaId) { setError("Please select an area"); return }
    if (!startAt || !endAt) { setError("Please pick the shift start and end"); return }
    if (new Date(endAt).getTime() <= new Date(startAt).getTime()) {
      setError("End must be after start")
      return
    }

    setSubmitting(true); setError("")

    try {
      const res = await fetch("/api/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          period,
          areaId: Number(areaId),
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
          notes,
          instructions,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.message || `Submit failed (${res.status})`)
      }
      router.push("/logbook")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submit failed")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface, color: C.onSurface }}>
        <TopBar title="OCP Industrial Intelligence" />

        <main style={{ padding: "40px 48px", display: "grid", gridTemplateColumns: "1fr 320px", gap: 24, alignItems: "flex-start" }}>

          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Header */}
            <div>
              <nav style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: C.onSurfaceVar, marginBottom: 10 }}>
                <span>Modules</span>
                <Icon name="chevron_right" size={12} color={C.onSurfaceVar}/>
                <a href="/logbook" style={{ color: C.onSurfaceVar, textDecoration: "none" }}>Logbook</a>
                <Icon name="chevron_right" size={12} color={C.onSurfaceVar}/>
                <span style={{ color: C.primary }}>New Report</span>
              </nav>
              <h1 style={{ margin: 0, fontSize: 30, fontWeight: 900, letterSpacing: "-0.04em", lineHeight: 1.05 }}>New Shift Report</h1>
              <p style={{ margin: "8px 0 0", fontSize: 13, color: C.onSurfaceVar }}>
                Filed by <strong>{userName}</strong>. Events that happened in the chosen area during the shift window will be linked automatically.
              </p>
            </div>

            <div style={{ background: C.surfaceContLowest, borderRadius: 16, border: `1px solid rgba(190,202,188,0.14)`, padding: "26px 26px", display: "flex", flexDirection: "column", gap: 22 }}>

              {/* Date + period */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline, marginBottom: 8 }}>Shift Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={e => { setDate(e.target.value); applyDefaults(e.target.value, period) }}
                    style={{
                      width: "100%", boxSizing: "border-box",
                      padding: "11px 14px",
                      background: C.surfaceContLowest,
                      border: "1px solid rgba(190,202,188,0.4)",
                      borderRadius: 8,
                      fontSize: 14, fontWeight: 600,
                      color: C.onSurface,
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                    }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline, marginBottom: 8 }}>Period</label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {(["DAY", "NIGHT"] as const).map(p => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => { setPeriod(p); applyDefaults(date, p) }}
                        style={{
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                          padding: "11px 12px",
                          background: period === p ? C.primary : C.surfaceContLowest,
                          color: period === p ? C.white : C.onSurfaceVar,
                          border: `1px solid ${period === p ? C.primary : "rgba(190,202,188,0.4)"}`,
                          borderRadius: 8,
                          fontSize: 12, fontWeight: 800, letterSpacing: "0.06em",
                          cursor: "pointer",
                          fontFamily: "'Plus Jakarta Sans', sans-serif",
                        }}
                      >
                        <Icon name={p === "NIGHT" ? "bedtime" : "wb_sunny"} size={14} color={period === p ? C.white : C.onSurfaceVar} fill={period === p}/>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Area */}
              <div>
                <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline, marginBottom: 8 }}>Area *</label>
                <StyledSelect
                  value={areaId}
                  onChange={setAreaId}
                  options={areas.map(a => ({ value: a.id, label: a.name }))}
                  placeholder={areas.length === 0 ? "Loading areas…" : "Select area"}
                  searchable
                />
              </div>

              {/* Window */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline, marginBottom: 8 }}>Start *</label>
                  <StyledDateTime value={startAt} onChange={setStartAt} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline, marginBottom: 8 }}>End *</label>
                  <StyledDateTime value={endAt} onChange={setEndAt} />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline, marginBottom: 8 }}>Shift Notes</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={4}
                  placeholder="What happened during the shift…"
                  style={{
                    width: "100%", boxSizing: "border-box",
                    padding: "12px 14px",
                    background: C.surfaceContLowest,
                    border: "1px solid rgba(190,202,188,0.4)",
                    borderRadius: 8,
                    fontSize: 13, lineHeight: 1.5,
                    color: C.onSurface, resize: "vertical",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                />
              </div>

              {/* Instructions */}
              <div>
                <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline, marginBottom: 8 }}>Handover Instructions</label>
                <textarea
                  value={instructions}
                  onChange={e => setInstructions(e.target.value)}
                  rows={3}
                  placeholder="What the next shift should know / do…"
                  style={{
                    width: "100%", boxSizing: "border-box",
                    padding: "12px 14px",
                    background: C.surfaceContLowest,
                    border: "1px solid rgba(190,202,188,0.4)",
                    borderRadius: 8,
                    fontSize: 13, lineHeight: 1.5,
                    color: C.onSurface, resize: "vertical",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                />
              </div>

              {error && (
                <div style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "10px 14px",
                  background: C.errorContainer,
                  borderRadius: 8,
                  color: C.error,
                  fontSize: 13, fontWeight: 600,
                }}>
                  <Icon name="error" size={16} color={C.error}/>
                  {error}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => router.push("/logbook")}
                  style={{
                    padding: "10px 18px",
                    background: "transparent",
                    border: "1px solid rgba(190,202,188,0.5)",
                    borderRadius: 8,
                    fontSize: 12, fontWeight: 800, color: C.onSurfaceVar,
                    cursor: "pointer",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    textTransform: "uppercase", letterSpacing: "0.08em",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "10px 22px",
                    background: submitting ? C.surfaceContHigh : C.primary,
                    color: submitting ? C.outline : C.white,
                    border: "none", borderRadius: 8,
                    fontSize: 12, fontWeight: 800,
                    cursor: submitting ? "not-allowed" : "pointer",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    textTransform: "uppercase", letterSpacing: "0.08em",
                    boxShadow: submitting ? "none" : "0 4px 16px rgba(0,97,44,0.25)",
                  }}
                >
                  <Icon name={submitting ? "sync" : "send"} size={14} color={submitting ? C.outline : C.white}/>
                  {submitting ? "Submitting…" : "Submit Shift Report"}
                </button>
              </div>
            </div>
          </form>

          {/* Side rail */}
          <aside style={{ display: "flex", flexDirection: "column", gap: 16, position: "sticky", top: 24 }}>
            <div style={{ background: C.surfaceContLowest, borderRadius: 14, border: `1px solid rgba(190,202,188,0.14)`, padding: "20px 22px" }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline, marginBottom: 12 }}>Shift Summary</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <Row label="Filed by" value={userName}/>
                <Row label="Date" value={date || "—"}/>
                <Row label="Period" value={period}/>
                <Row label="Area" value={areas.find(a => a.id === areaId)?.name ?? "—"}/>
                <Row label="Duration" value={durationLabel}/>
              </div>
            </div>

            <div style={{ background: C.surfaceContLow, borderRadius: 14, padding: "16px 18px", border: `1px solid rgba(190,202,188,0.14)`, fontSize: 12, color: C.onSurfaceVar, lineHeight: 1.55 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.primary }}>
                <Icon name="lightbulb" size={14} color={C.primary}/> Tip
              </div>
              Once submitted, the shift report shows every downtime event that fell within the start–end window for the chosen area. Click any shift in the list to see them.
            </div>
          </aside>
        </main>
      </div>

      <style>{`
        .material-symbols-outlined{font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-smoothing:antialiased}
      `}</style>
    </>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 12 }}>
      <span style={{ color: C.outline, fontWeight: 600 }}>{label}</span>
      <span style={{ color: C.onSurface, fontWeight: 700, textAlign: "right" }}>{value}</span>
    </div>
  )
}
