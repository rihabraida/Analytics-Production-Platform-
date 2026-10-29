"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import TopBar from "@/components/layout/TopBar"
import { SECTION_CATALOG, type ReportEntity, type ReportStatus } from "@/components/reports/types"

const C = {
  surface:           "#f8faf6",
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  outlineVar:        "#becabc",
  primary:           "#00612c",
  error:             "#ba1a1a",
  warning:           "#7a5200",
  white:             "#ffffff",
}

const STATUS_META: Record<ReportStatus, { bg: string; color: string; label: string }> = {
  DRAFT:      { bg: "#e7e9e5",            color: C.outline, label: "Draft"      },
  GENERATING: { bg: "#fff3cd",            color: C.warning, label: "Generating" },
  READY:      { bg: "rgba(0,97,44,0.10)", color: C.primary, label: "Ready"      },
  FAILED:     { bg: "#ffdad6",            color: C.error,   label: "Failed"     },
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  })
}

export default function ReportDetailPage() {
  const router  = useRouter()
  const params  = useParams<{ id: string }>()
  const id      = params?.id

  const [report, setReport] = useState<ReportEntity | null>(null)
  const [error,  setError]  = useState<string | null>(null)
  const [busy,   setBusy]   = useState(false)

  const load = async () => {
    if (!id) return
    try {
      const res = await fetch(`/api/reports/${id}`, { cache: "no-store" })
      if (!res.ok) throw new Error()
      setReport(await res.json())
    } catch {
      setError("Couldn't load report.")
    }
  }

  useEffect(() => { load() }, [id])

  const regenerate = async () => {
    if (!id || busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/reports/${id}/generate`, { method: "POST" })
      if (!res.ok) throw new Error("Regeneration failed")
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Regeneration failed")
    } finally {
      setBusy(false)
    }
  }

  if (!report && !error) {
    return (
      <div style={{ padding: 60, textAlign: "center", color: C.outline, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        Loading…
      </div>
    )
  }

  if (error || !report) {
    return (
      <div style={{ padding: 60, textAlign: "center", color: C.error, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        {error || "Report not found."}
      </div>
    )
  }

  const sm = STATUS_META[report.status]
  const enabled = report.sections.filter(s => s.enabled)
  // Cache-bust on updatedAt so a regenerate reflects immediately in the iframe.
  const pdfHref = report.pdfUrl ? `/api/reports/${report.id}/pdf?v=${encodeURIComponent(report.updatedAt)}` : null

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface, color: C.onSurface }}>
        <TopBar title="Reports"/>

        <main style={{ padding: "36px 40px", display: "flex", flexDirection: "column", gap: 22 }}>

          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
            <div>
              <nav style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: C.onSurfaceVar, marginBottom: 10 }}>
                <button onClick={() => router.push("/reports")} style={{ background: "transparent", border: "none", padding: 0, color: C.onSurfaceVar, cursor: "pointer", fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", letterSpacing: "inherit", textTransform: "inherit" }}>Reports</button>
                <span className="material-symbols-outlined" style={{ fontSize: 12 }}>chevron_right</span>
                <span style={{ color: C.primary }}>RPT-{String(report.id).padStart(4, "0")}</span>
              </nav>
              <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.1 }}>{report.title}</h1>
              <p style={{ margin: "8px 0 0", fontSize: 12, color: C.onSurfaceVar }}>
                {report.site} · {fmtDate(report.rangeStart)} → {fmtDate(report.rangeEnd)}
              </p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={regenerate} disabled={busy} style={outlineBtn}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{busy ? "progress_activity" : "refresh"}</span>
                {busy ? "Regenerating…" : "Regenerate"}
              </button>
              {pdfHref && (
                <a href={pdfHref} target="_blank" rel="noopener noreferrer" style={primaryBtnAnchor}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>open_in_new</span>
                  Open PDF
                </a>
              )}
            </div>
          </div>

          {/* Status row */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", padding: "4px 12px", borderRadius: 999, background: sm.bg, color: sm.color, fontSize: 10, fontWeight: 800, letterSpacing: "0.08em" }}>
              {sm.label.toUpperCase()}
            </span>
            <span style={{ fontSize: 12, color: C.outline }}>
              Created {fmtDate(report.createdAt)} · by {report.createdByName || "—"}
            </span>
            {report.errorMsg && (
              <div style={{ flex: "1 1 100%", padding: "10px 14px", background: "#ffdad6", color: "#93000a", borderRadius: 8, fontSize: 12 }}>
                <strong>Error:</strong> {report.errorMsg}
              </div>
            )}
          </div>

          {/* Two-column: PDF iframe + sections sidebar */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 22, alignItems: "start" }}>
            <div style={{
              background: C.surfaceContLowest,
              border: `1px solid rgba(190,202,188,0.18)`,
              borderRadius: 16, overflow: "hidden",
              minHeight: 720,
            }}>
              {pdfHref ? (
                <iframe
                  src={pdfHref}
                  style={{ width: "100%", height: "calc(100vh - 280px)", minHeight: 720, border: "none", display: "block" }}
                  title={report.title}
                />
              ) : (
                <div style={{ padding: 60, textAlign: "center", color: C.outline }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 36, color: C.outlineVar, display: "block", marginBottom: 8 }}>
                    {report.status === "GENERATING" ? "hourglass_top" : "description"}
                  </span>
                  {report.status === "GENERATING"
                    ? "PDF is being rendered… this page will update shortly."
                    : "No PDF available yet. Click \"Regenerate\" to render one."}
                </div>
              )}
            </div>

            <aside style={{ background: C.surfaceContLowest, border: `1px solid rgba(190,202,188,0.18)`, borderRadius: 16, padding: "20px 22px" }}>
              <h3 style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 800 }}>Included Sections</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {enabled.length === 0 && <div style={{ fontSize: 12, color: C.outline }}>No sections enabled.</div>}
                {enabled.map(s => {
                  const meta = SECTION_CATALOG.find(m => m.id === s.id)
                  if (!meta) return null
                  return (
                    <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: C.surfaceContLow, borderRadius: 8 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 16, color: C.primary }}>{meta.icon}</span>
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{meta.title}</span>
                    </div>
                  )
                })}
              </div>
            </aside>
          </div>

        </main>
      </div>
    </>
  )
}

const outlineBtn: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 6,
  padding: "10px 16px", borderRadius: 10,
  background: "transparent", color: C.onSurfaceVar,
  border: `1px solid rgba(190,202,188,0.5)`,
  fontSize: 12, fontWeight: 700, cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}
const primaryBtnAnchor: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 6,
  padding: "10px 18px", borderRadius: 10,
  background: C.primary, color: C.white,
  textDecoration: "none",
  fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  boxShadow: "0 4px 14px rgba(0,97,44,0.22)",
}
