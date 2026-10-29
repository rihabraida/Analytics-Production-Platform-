"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import TopBar from "@/components/layout/TopBar"
import { useConfirm } from "@/components/ui/ConfirmDialog"
import type { ReportEntity, ReportStatus } from "@/components/reports/types"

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

const STATUS_META: Record<ReportStatus, { bg: string; color: string; label: string }> = {
  DRAFT:      { bg: C.surfaceContHigh,   color: C.outline,  label: "Draft"      },
  GENERATING: { bg: "#fff3cd",           color: C.warning,  label: "Generating" },
  READY:      { bg: "rgba(0,97,44,0.10)",color: C.primary,  label: "Ready"      },
  FAILED:     { bg: "#ffdad6",           color: C.error,    label: "Failed"     },
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  })
}

export default function ReportsListPage() {
  const router = useRouter()
  const { confirm } = useConfirm()
  const [reports, setReports] = useState<ReportEntity[] | null>(null)
  const [error,   setError]   = useState<string | null>(null)

  const load = async () => {
    try {
      const res = await fetch("/api/reports", { cache: "no-store" })
      if (!res.ok) throw new Error()
      setReports(await res.json())
    } catch {
      setError("Couldn't load reports.")
    }
  }

  useEffect(() => { load() }, [])

  const remove = async (id: string) => {
    const ok = await confirm({
      title:        "Delete report",
      message:      "The PDF will be removed too. This cannot be undone.",
      confirmLabel: "Delete",
      tone:         "danger",
    })
    if (!ok) return
    await fetch(`/api/reports/${id}`, { method: "DELETE" })
    load()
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
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", color: C.primary, textTransform: "uppercase", marginBottom: 6 }}>
                Operational Documents
              </div>
              <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 }}>Reports</h1>
              <p style={{ margin: "8px 0 0", fontSize: 13, color: C.onSurfaceVar }}>
                Generated reports for shift handovers, weekly reviews and audits.
              </p>
            </div>
            <button
              onClick={() => router.push("/reports/new")}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "12px 22px", borderRadius: 12, border: "none",
                background: C.primary, color: C.white,
                fontSize: 13, fontWeight: 700, cursor: "pointer",
                boxShadow: "0 4px 14px rgba(0,97,44,0.24)",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>note_add</span>
              New Report
            </button>
          </div>

          {/* List */}
          {error && <div style={{ padding: 14, background: "#fee2e2", color: "#991b1b", borderRadius: 10 }}>{error}</div>}

          {reports === null && <div style={{ padding: 40, color: C.outline, textAlign: "center" }}>Loading…</div>}

          {reports && reports.length === 0 && (
            <div style={{
              padding: "60px 30px", textAlign: "center",
              background: C.surfaceContLowest, borderRadius: 16,
              border: `1px dashed rgba(190,202,188,0.5)`,
            }}>
              <span className="material-symbols-outlined" style={{ fontSize: 36, color: C.outlineVar }}>description</span>
              <h3 style={{ margin: "12px 0 4px", fontWeight: 700 }}>No reports yet</h3>
              <p style={{ margin: 0, color: C.outline, fontSize: 13 }}>Click "New Report" to build one from the analytics data.</p>
            </div>
          )}

          {reports && reports.length > 0 && (
            <div style={{ background: C.surfaceContLowest, borderRadius: 16, border: `1px solid rgba(190,202,188,0.18)`, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: C.surfaceContLow }}>
                    {["Title", "Period", "Generated By", "Status", "Created", ""].map((c, i) => (
                      <th key={i} style={{ padding: "12px 22px", textAlign: "left", fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: C.outline }}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r, i) => {
                    const sm = STATUS_META[r.status]
                    return (
                      <tr key={r.id}
                          style={{ borderTop: i > 0 ? "1px solid rgba(190,202,188,0.18)" : "none", cursor: "pointer", transition: "background 0.12s" }}
                          onClick={() => router.push(`/reports/${r.id}`)}
                          onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,97,44,0.03)")}
                          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                      >
                        <td style={{ padding: "16px 22px", fontWeight: 700, fontSize: 13 }}>
                          {r.title}
                          <div style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: C.outline, marginTop: 2 }}>RPT-{String(r.id).padStart(4, "0")}</div>
                        </td>
                        <td style={{ padding: "16px 22px", fontSize: 12, color: C.onSurfaceVar, fontFamily: "'IBM Plex Mono', monospace" }}>
                          {fmtDate(r.rangeStart).split(",")[0]} – {fmtDate(r.rangeEnd).split(",")[0]}
                        </td>
                        <td style={{ padding: "16px 22px", fontSize: 12, color: C.onSurfaceVar }}>{r.createdByName || "—"}</td>
                        <td style={{ padding: "16px 22px" }}>
                          <span style={{ display: "inline-flex", padding: "4px 10px", borderRadius: 999, background: sm.bg, color: sm.color, fontSize: 10, fontWeight: 800, letterSpacing: "0.06em" }}>
                            {sm.label.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: "16px 22px", fontSize: 12, color: C.outline, fontFamily: "'IBM Plex Mono', monospace" }}>{fmtDate(r.createdAt)}</td>
                        <td style={{ padding: "12px 18px", textAlign: "right", whiteSpace: "nowrap" }} onClick={e => e.stopPropagation()}>
                          {r.pdfUrl && (
                            <a
                              href={`/api/reports/${r.id}/pdf`}
                              target="_blank" rel="noopener noreferrer"
                              style={iconLink}
                              title="Open PDF"
                              onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,97,44,0.08)")}
                              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: 16, color: C.primary }}>picture_as_pdf</span>
                            </a>
                          )}
                          <button
                            onClick={() => remove(r.id)}
                            title="Delete"
                            style={iconBtn}
                            onMouseEnter={e => (e.currentTarget.style.background = "rgba(186,26,26,0.08)")}
                            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 16, color: C.error }}>delete</span>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

        </main>
      </div>
    </>
  )
}

const iconBtn: React.CSSProperties = {
  width: 32, height: 32, borderRadius: 8, border: "none", background: "transparent",
  display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
  marginLeft: 4, transition: "background 0.12s",
}
const iconLink: React.CSSProperties = { ...iconBtn, textDecoration: "none" }
