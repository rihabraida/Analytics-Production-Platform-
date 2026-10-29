"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import TopBar from "@/components/layout/TopBar"
import StyledDateTime from "@/components/ui/StyledDateTime"
import {
  DEFAULT_SECTIONS, SECTION_CATALOG,
  type ReportSectionRef, type SectionMeta,
} from "@/components/reports/types"

const C = {
  surface:           "#f8faf6",
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  surfaceContHigh:   "#e7e9e5",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  outlineVar:        "#becabc",
  primary:           "#00612c",
  error:             "#ba1a1a",
  warning:           "#7a5200",
  white:             "#ffffff",
}

function isoNow() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function isoDayStart() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T00:00`
}

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 10, fontWeight: 800,
  textTransform: "uppercase", letterSpacing: "0.12em",
  color: C.onSurfaceVar, marginBottom: 8,
}
const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box",
  padding: "12px 14px",
  background: C.surfaceContLowest,
  border: `1px solid rgba(190,202,188,0.35)`, borderRadius: 10,
  fontSize: 14, color: C.onSurface, outline: "none",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}

export default function NewReportPage() {
  const router = useRouter()

  const [title,      setTitle]      = useState("Daily Performance Report — BBP")
  const [site,       setSite]       = useState("BBP")
  const [rangeStart, setRangeStart] = useState(isoDayStart())
  const [rangeEnd,   setRangeEnd]   = useState(isoNow())
  const [dayEng,     setDayEng]     = useState("")
  const [nightEng,   setNightEng]   = useState("")
  const [sections,   setSections]   = useState<ReportSectionRef[]>(DEFAULT_SECTIONS)

  const [submitting, setSubmitting] = useState<"idle"|"creating"|"generating">("idle")
  const [error,      setError]      = useState<string | null>(null)

  const enabledCount = sections.filter(s => s.enabled).length
  const ready = !!(title && rangeStart && rangeEnd && enabledCount > 0)


  const toggle = (id: string) =>
    setSections(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s))

  const move = (idx: number, dir: -1 | 1) => {
    setSections(prev => {
      const next = [...prev]
      const j = idx + dir
      if (j < 0 || j >= next.length) return prev
      ;[next[idx], next[j]] = [next[j], next[idx]]
      return next
    })
  }

  const meta = useMemo(() => {
    const m: Record<string, SectionMeta> = {}
    for (const s of SECTION_CATALOG) m[s.id] = s
    return m
  }, [])

 

  const submit = async () => {
    if (!ready || submitting !== "idle") return
    setSubmitting("creating")
    setError(null)

    try {
      
      const createRes = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          site,
          rangeStart: new Date(rangeStart).toISOString(),
          rangeEnd:   new Date(rangeEnd).toISOString(),
          dayShiftEngineer:   dayEng   || undefined,
          nightShiftEngineer: nightEng || undefined,
          sections,
        }),
      })
      const created = await createRes.json().catch(() => ({}))
      if (!createRes.ok) {
        const detail = created?.message || `HTTP ${createRes.status}`
        throw new Error(`Create failed: ${Array.isArray(detail) ? detail.join(", ") : detail}`)
      }

      setSubmitting("generating")
      const genRes = await fetch(`/api/reports/${created.id}/generate`, { method: "POST" })
      const genBody = await genRes.json().catch(() => ({}))
      if (!genRes.ok) {
        const detail = genBody?.message || `HTTP ${genRes.status}`
        throw new Error(`PDF generation failed: ${Array.isArray(detail) ? detail.join(", ") : detail}`)
      }

      router.push(`/reports/${created.id}`)
    } catch (err) {
      console.error("[Reports/new] submit failed", err)
      setError(err instanceof Error ? err.message : "Something went wrong.")
      setSubmitting("idle")
    }
  }


  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface, color: C.onSurface }}>
        <TopBar title="Reports"/>

        <main style={{ padding: "36px 40px", display: "flex", flexDirection: "column", gap: 24 }}>

          {/* Header */}
          <div>
            <nav style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: C.onSurfaceVar, marginBottom: 10 }}>
              <button onClick={() => router.push("/reports")} style={{ background: "transparent", border: "none", padding: 0, color: C.onSurfaceVar, cursor: "pointer", fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", letterSpacing: "inherit", textTransform: "inherit" }}>Reports</button>
              <span className="material-symbols-outlined" style={{ fontSize: 12 }}>chevron_right</span>
              <span style={{ color: C.primary }}>New Report</span>
            </nav>
            <h1 style={{ margin: 0, fontSize: 30, fontWeight: 900, letterSpacing: "-0.04em", lineHeight: 1 }}>Build a Report</h1>
            <p style={{ margin: "8px 0 0", fontSize: 13, color: C.onSurfaceVar, maxWidth: 680 }}>
              Pick a date range, choose the sections you want, and we'll render a print-ready PDF using your live analytics data.
            </p>
          </div>

          {/* Two-column: form + preview */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 24, alignItems: "start" }}>

            {/* ── LEFT: form ── */}
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

              {/* Card 1: Header info */}
              <Card title="01. Report Details" icon="badge">
                <Grid cols={2}>
                  <Field label="Title">
                    <input value={title} onChange={e => setTitle(e.target.value)} style={inputStyle}/>
                  </Field>
                  <Field label="Site">
                    <input value={site} onChange={e => setSite(e.target.value)} style={inputStyle}/>
                  </Field>
                  <Field label="Day-shift engineer (optional)">
                    <input value={dayEng}   onChange={e => setDayEng(e.target.value)}   style={inputStyle} placeholder="e.g. BENRAIS Nawfal"/>
                  </Field>
                  <Field label="Night-shift engineer (optional)">
                    <input value={nightEng} onChange={e => setNightEng(e.target.value)} style={inputStyle} placeholder="e.g. SADIK Fatima Zahra"/>
                  </Field>
                </Grid>
              </Card>

              {/* Card 2: Period */}
              <Card title="02. Period" icon="event_note">
                <Grid cols={2}>
                  <Field label="Range start">
                    <StyledDateTime value={rangeStart} onChange={setRangeStart} placeholder="Pick start"/>
                  </Field>
                  <Field label="Range end">
                    <StyledDateTime value={rangeEnd} onChange={setRangeEnd} placeholder="Pick end" min={rangeStart || undefined}/>
                  </Field>
                </Grid>
                <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                  {[
                    { l: "Today",        a: () => { setRangeStart(isoDayStart()); setRangeEnd(isoNow()) } },
                    { l: "Last 7 days",  a: () => { const d = new Date(); d.setDate(d.getDate()-7); setRangeStart(toLocal(d)); setRangeEnd(isoNow()) } },
                    { l: "Last 30 days", a: () => { const d = new Date(); d.setDate(d.getDate()-30); setRangeStart(toLocal(d)); setRangeEnd(isoNow()) } },
                  ].map(p => (
                    <button key={p.l} onClick={p.a} style={chipBtn}>{p.l}</button>
                  ))}
                </div>
              </Card>

              {/* Card 3: Sections */}
              <Card title={`03. Sections (${enabledCount} selected)`} icon="dashboard_customize">
                <p style={{ margin: "0 0 12px", fontSize: 12, color: C.outline }}>
                  Toggle to include, drag arrows to reorder. Sections marked <i>data not yet wired</i> render a placeholder layout — they'll fill in when their backend modules ship.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {sections.map((s, i) => {
                    const m = meta[s.id]
                    if (!m) return null
                    return (
                      <div key={s.id} style={{
                        display: "flex", alignItems: "center", gap: 12,
                        padding: "12px 14px",
                        background: s.enabled ? "rgba(0,97,44,0.04)" : C.surfaceContLow,
                        border: `1px solid ${s.enabled ? "rgba(0,97,44,0.22)" : "transparent"}`,
                        borderRadius: 10, transition: "all 0.12s",
                      }}>
                        <div style={{ display: "flex", flexDirection: "column" }}>
                          <button onClick={() => move(i, -1)} disabled={i === 0} style={moveBtn(i === 0)}>
                            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>arrow_drop_up</span>
                          </button>
                          <button onClick={() => move(i,  1)} disabled={i === sections.length - 1} style={moveBtn(i === sections.length - 1)}>
                            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>arrow_drop_down</span>
                          </button>
                        </div>
                        <div style={{
                          width: 36, height: 36, borderRadius: 8, flexShrink: 0,
                          background: s.enabled ? "rgba(0,97,44,0.10)" : C.surfaceContHigh,
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <span className="material-symbols-outlined" style={{ fontSize: 18, color: s.enabled ? C.primary : C.outline }}>{m.icon}</span>
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontSize: 13, fontWeight: 700, color: C.onSurface }}>{m.title}</span>
                            {m.status === "stub" && (
                              <span style={{ fontSize: 9, fontWeight: 800, padding: "2px 6px", borderRadius: 4, background: "#fff3cd", color: C.warning, letterSpacing: "0.06em" }}>
                                DATA STUB
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 11, color: C.outline, marginTop: 2, lineHeight: 1.45 }}>{m.description}</div>
                        </div>
                        <Toggle on={s.enabled} onChange={() => toggle(s.id)}/>
                      </div>
                    )
                  })}
                </div>
              </Card>

              {error && (
                <div style={{ padding: "12px 16px", background: "#ffdad6", color: "#93000a", borderRadius: 10, fontSize: 12, fontWeight: 600 }}>
                  {error}
                </div>
              )}
            </div>

            {/* ── RIGHT: live summary ── */}
            <aside style={{ position: "sticky", top: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ background: C.surfaceContLowest, border: `1px solid rgba(190,202,188,0.18)`, borderRadius: 16, padding: "20px 22px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18, color: C.primary }}>preview</span>
                  <h3 style={{ margin: 0, fontSize: 13, fontWeight: 800, letterSpacing: "-0.01em" }}>Report Summary</h3>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  {[
                    { l: "Title",       v: title || "—" },
                    { l: "Site",        v: site  || "—" },
                    { l: "Period",      v: rangeStart && rangeEnd ? `${new Date(rangeStart).toLocaleDateString()} – ${new Date(rangeEnd).toLocaleDateString()}` : "—" },
                    { l: "Day shift",   v: dayEng   || "—" },
                    { l: "Night shift", v: nightEng || "—" },
                    { l: "Sections",    v: `${enabledCount} of ${sections.length}` },
                  ].map(r => (
                    <div key={r.l} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid rgba(190,202,188,0.18)", gap: 12 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: C.outline, textTransform: "uppercase", letterSpacing: "0.08em" }}>{r.l}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", textAlign: "right" }}>{r.v}</span>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: 14, padding: "10px 12px", borderRadius: 10, background: ready ? "rgba(0,97,44,0.06)" : C.surfaceContLow, display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: ready ? C.primary : C.outlineVar }}/>
                  <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", color: ready ? C.primary : C.outline, textTransform: "uppercase" }}>
                    {ready ? "Ready to generate" : "Fill all sections"}
                  </span>
                </div>
              </div>

              <button
                onClick={submit}
                disabled={!ready || submitting !== "idle"}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  padding: "14px 22px", borderRadius: 12, border: "none",
                  background: !ready || submitting !== "idle" ? C.surfaceContHigh : C.primary,
                  color:      !ready || submitting !== "idle" ? C.outline           : C.white,
                  fontSize: 13, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase",
                  cursor: !ready || submitting !== "idle" ? "not-allowed" : "pointer",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  boxShadow: !ready || submitting !== "idle" ? "none" : "0 6px 20px rgba(0,97,44,0.22)",
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                  {submitting === "idle" ? "picture_as_pdf" : "progress_activity"}
                </span>
                {submitting === "idle"      && "Generate PDF"}
                {submitting === "creating"   && "Saving…"}
                {submitting === "generating" && "Rendering PDF…"}
              </button>

              <button
                onClick={() => router.push("/reports")}
                disabled={submitting !== "idle"}
                style={{
                  padding: "10px 20px", borderRadius: 10,
                  background: "transparent", color: C.onSurfaceVar,
                  border: `1px solid rgba(190,202,188,0.5)`,
                  fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase",
                  cursor: submitting !== "idle" ? "not-allowed" : "pointer",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
              >
                Cancel
              </button>
            </aside>
          </div>
        </main>
      </div>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function toLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function Card({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div style={{ background: C.surfaceContLowest, border: `1px solid rgba(190,202,188,0.18)`, borderRadius: 16, padding: "22px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <span className="material-symbols-outlined" style={{ fontSize: 18, color: C.primary }}>{icon}</span>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, letterSpacing: "-0.01em" }}>{title}</h3>
      </div>
      {children}
    </div>
  )
}

function Grid({ cols, children }: { cols: number; children: React.ReactNode }) {
  return <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 14 }}>{children}</div>
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  )
}

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      onClick={onChange}
      style={{
        width: 38, height: 22, borderRadius: 999, border: "none", cursor: "pointer",
        background: on ? C.primary : C.surfaceContHigh,
        position: "relative", transition: "background 0.15s",
        flexShrink: 0,
      }}
      aria-pressed={on}
    >
      <span style={{
        position: "absolute", top: 2, left: on ? 18 : 2,
        width: 18, height: 18, borderRadius: "50%",
        background: C.white, transition: "left 0.15s",
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
      }}/>
    </button>
  )
}

const chipBtn: React.CSSProperties = {
  padding: "6px 12px", borderRadius: 999, border: `1px solid rgba(190,202,188,0.5)`,
  background: "transparent", color: C.onSurfaceVar,
  fontSize: 11, fontWeight: 700, cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}

const moveBtn = (disabled: boolean): React.CSSProperties => ({
  width: 22, height: 16, padding: 0, border: "none",
  background: "transparent", cursor: disabled ? "not-allowed" : "pointer",
  display: "inline-flex", alignItems: "center", justifyContent: "center",
  color: disabled ? C.outlineVar : C.outline,
  opacity: disabled ? 0.4 : 1,
})
