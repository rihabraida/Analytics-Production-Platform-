"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { C, todayKey } from "./tokens"
import Icon from "./Icon"
import { useConfirm } from "@/components/ui/ConfirmDialog"

type ReagentKey = "amine" | "acide" | "ester" | "floccuent"

interface ReagentDef {
  key: ReagentKey
  label: string
  unit: string
  hint: string
  defaultTarget: string
}

const REAGENTS: ReagentDef[] = [
  { key: "amine",     label: "Dosage Amine",     unit: "g/ts EC",  hint: "Collector", defaultTarget: "120" },
  { key: "acide",     label: "Dosage Acide",     unit: "g/ts EC",  hint: "Depressor", defaultTarget: "400" },
  { key: "ester",     label: "Dosage Ester",     unit: "g/ts EC",  hint: "Frother",   defaultTarget: "120" },
  { key: "floccuent", label: "Dosage Floccuent", unit: "g/tsm",    hint: "Thickener", defaultTarget: "20"  },
]

interface Dosage { value: string; target: string }
type Dosages = Record<ReagentKey, Dosage>

function emptyDosages(): Dosages {
  const out = {} as Dosages
  for (const r of REAGENTS) out[r.key] = { value: "", target: r.defaultTarget }
  return out
}

interface ApiReagentEntry {
  id: string
  date: string
  dosages: Record<string, { value: string; target: string }>
  notes: string
  createdByName?: string | null
  updatedAt: string
}

function pctFor(d: Dosage): number | null {
  const v = parseFloat(d.value.replace(",", "."))
  const t = parseFloat(d.target.replace(",", "."))
  if (isNaN(v) || isNaN(t) || t === 0) return null
  return (v / t) * 100
}

function pctColor(pct: number | null): string {
  if (pct === null) return C.outline
  if (pct >= 80) return C.primary
  if (pct >= 40) return C.warning
  return C.error
}

export default function ReagentsTab() {
  const { confirm } = useConfirm()
  const dateRef = useRef(todayKey())
  const [dosages, setDosages]   = useState<Dosages>(emptyDosages())
  const [notes, setNotes]       = useState("")
  const [loaded, setLoaded]     = useState(false)
  const [busy, setBusy]         = useState(false)
  const [dirty, setDirty]       = useState(false)
  const [savedAt, setSavedAt]   = useState<string | null>(null)
  const [savedBy, setSavedBy]   = useState<string | null>(null)
  const [recordId, setRecordId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState("")
  const [savedMsg, setSavedMsg] = useState("")

  const flash = useCallback((kind: "ok" | "err", msg: string) => {
    if (kind === "ok") { setSavedMsg(msg); setErrorMsg(""); setTimeout(() => setSavedMsg(""), 2500) }
    else { setErrorMsg(msg); setSavedMsg(""); setTimeout(() => setErrorMsg(""), 4500) }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`/api/reagent-entries?date=${dateRef.current}`, { cache: "no-store" })
        if (!res.ok) throw new Error("load failed")
        const data: ApiReagentEntry | null = await res.json()
        if (!cancelled && data && data.id) {
          const merged = emptyDosages()
          for (const r of REAGENTS) {
            const saved = data.dosages?.[r.key]
            if (saved) {
              merged[r.key] = {
                value: String(saved.value ?? ""),
                target: String(saved.target ?? r.defaultTarget),
              }
            }
          }
          setDosages(merged)
          setNotes(data.notes ?? "")
          setRecordId(data.id)
          setSavedAt(data.updatedAt)
          setSavedBy(data.createdByName ?? null)
        }
      } catch (err) {
        console.error("[reagents] load failed", err)
        if (!cancelled) flash("err", "Failed to load reagent entry — starting blank")
      } finally {
        if (!cancelled) setLoaded(true)
      }
    })()
    return () => { cancelled = true }
  }, [flash])

  const setField = useCallback((key: ReagentKey, field: keyof Dosage, val: string) => {
    setDosages(prev => ({ ...prev, [key]: { ...prev[key], [field]: val } }))
    setDirty(true)
  }, [])

  const setNotesField = useCallback((val: string) => {
    setNotes(val); setDirty(true)
  }, [])

  const overallPct = useMemo(() => {
    const pcts = REAGENTS.map(r => pctFor(dosages[r.key])).filter((p): p is number => p !== null)
    if (pcts.length === 0) return null
    return pcts.reduce((a, b) => a + b, 0) / pcts.length
  }, [dosages])

  const save = useCallback(async () => {
    setBusy(true)
    try {
      const payload = {
        date: dateRef.current,
        dosages,
        notes,
      }
      const res = await fetch(`/api/reagent-entries`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.message || `Save failed (${res.status})`)
      }
      const data: ApiReagentEntry = await res.json()
      setRecordId(data.id)
      setSavedAt(data.updatedAt)
      setSavedBy(data.createdByName ?? null)
      setDirty(false)
      flash("ok", "Reagent consumption saved")
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Save failed")
    } finally {
      setBusy(false)
    }
  }, [dosages, notes, flash])

  const clearEntry = useCallback(async () => {
    if (!recordId) {
      setDosages(emptyDosages()); setNotes(""); setDirty(false); return
    }
    const ok = await confirm({
      title:        "Delete reagent entry",
      message:      "Today's reagent entry will be permanently removed.",
      confirmLabel: "Delete",
      tone:         "danger",
    })
    if (!ok) return
    try {
      const res = await fetch(`/api/reagent-entries/${recordId}`, { method: "DELETE" })
      if (!res.ok && res.status !== 204) throw new Error(`Delete failed (${res.status})`)
      setDosages(emptyDosages())
      setNotes("")
      setRecordId(null)
      setSavedAt(null)
      setSavedBy(null)
      setDirty(false)
      flash("ok", "Reagent entry deleted")
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Delete failed")
    }
  }, [recordId, flash, confirm])

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1 }}>Reagent Consumption</h2>
          <p style={{ margin: "8px 0 0", fontSize: 13, color: C.onSurfaceVar, maxWidth: 700 }}>
            Daily dosages for the four reagents — measured value versus operating target. The daily BBP report
            renders these as the Reagent Consumption strip with % of target.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {savedAt && (
            <span style={{ fontSize: 11, color: C.onSurfaceVar, fontWeight: 600 }}>
              {dirty ? "Unsaved changes" : `Saved · ${new Date(savedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`}
              {savedBy && !dirty && <span style={{ color: C.outline, fontWeight: 500 }}> by {savedBy}</span>}
            </span>
          )}
          <button
            onClick={clearEntry}
            disabled={!recordId && !dirty}
            style={{
              padding: "10px 16px",
              background: "transparent",
              border: `1px solid rgba(190,202,188,0.5)`,
              borderRadius: 8,
              fontSize: 12, fontWeight: 700, color: (!recordId && !dirty) ? C.outlineVar : C.onSurfaceVar,
              cursor: (!recordId && !dirty) ? "not-allowed" : "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              textTransform: "uppercase", letterSpacing: "0.08em",
            }}
          >
            {recordId ? "Delete" : "Clear"}
          </button>
          <button
            onClick={save}
            disabled={busy}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "10px 18px",
              background: busy ? C.surfaceContHigh : C.primary,
              border: "none", borderRadius: 8,
              fontSize: 12, fontWeight: 800, color: busy ? C.outline : C.white,
              cursor: busy ? "not-allowed" : "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              textTransform: "uppercase", letterSpacing: "0.08em",
              boxShadow: busy ? "none" : "0 4px 16px rgba(0,97,44,0.25)",
            }}
          >
            <Icon name={busy ? "sync" : "save"} size={14} color={busy ? C.outline : C.white}/>
            {busy ? "Saving" : "Save Reagents"}
          </button>
        </div>
      </section>

      {!loaded ? (
        <div style={{ padding: 60, display: "flex", justifyContent: "center" }}>
          <span style={{ fontSize: 12, color: C.outline }}>Loading reagent entry…</span>
        </div>
      ) : (
        <>
          {/* KPI strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14 }}>
            <div style={{ background: C.surfaceContLowest, borderRadius: 12, padding: "16px 18px", border: `1px solid rgba(190,202,188,0.14)` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline }}>Avg of target</span>
                <Icon name="speed" size={15} color={C.primary}/>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                <span style={{ fontSize: 26, fontWeight: 900, letterSpacing: "-0.04em", color: pctColor(overallPct), fontFamily: "'IBM Plex Mono', monospace" }}>
                  {overallPct === null ? "—" : overallPct.toFixed(0)}
                </span>
                {overallPct !== null && <span style={{ fontSize: 12, fontWeight: 500, color: C.onSurfaceVar }}>%</span>}
              </div>
            </div>

            {REAGENTS.map(r => {
              const d = dosages[r.key]
              const pct = pctFor(d)
              return (
                <div key={r.key} style={{ background: C.surfaceContLowest, borderRadius: 12, padding: "16px 18px", border: `1px solid rgba(190,202,188,0.14)` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline }}>{r.label}</span>
                    <Icon name="science" size={15} color={pctColor(pct)}/>
                  </div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                    <span style={{ fontSize: 26, fontWeight: 900, letterSpacing: "-0.04em", color: C.onSurface, fontFamily: "'IBM Plex Mono', monospace" }}>
                      {d.value || "—"}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: C.outline }}>{r.unit}</span>
                  </div>
                  <div style={{ marginTop: 4, fontSize: 10, fontWeight: 700, color: pctColor(pct) }}>
                    {pct === null ? "Set value to compute" : `${pct.toFixed(0)}% of ${d.target}`}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Dosage editor */}
          <div style={{ background: C.surfaceContLowest, borderRadius: 16, border: `1px solid rgba(190,202,188,0.14)`, overflow: "hidden" }}>
            <div style={{
              padding: "14px 24px",
              background: C.primary,
              color: C.white,
              fontSize: 13, fontWeight: 800, letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}>
              Reagent dosages — {dateRef.current}
            </div>

            {/* Header */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "1.4fr 1fr 1fr 1fr",
              borderBottom: `1px solid rgba(190,202,188,0.20)`,
              background: C.surfaceContLow,
              fontSize: 11, fontWeight: 700, color: C.outline,
              textTransform: "uppercase", letterSpacing: "0.08em",
            }}>
              <div style={{ padding: "14px 20px" }}>Reagent</div>
              <div style={{ padding: "14px 18px", borderLeft: `1px solid rgba(190,202,188,0.16)`, textAlign: "center" }}>Measured</div>
              <div style={{ padding: "14px 18px", borderLeft: `1px solid rgba(190,202,188,0.16)`, textAlign: "center" }}>Target</div>
              <div style={{ padding: "14px 18px", borderLeft: `1px solid rgba(190,202,188,0.16)`, textAlign: "center" }}>% of target</div>
            </div>

            {REAGENTS.map(r => {
              const d = dosages[r.key]
              const pct = pctFor(d)
              return (
                <div key={r.key} style={{
                  display: "grid",
                  gridTemplateColumns: "1.4fr 1fr 1fr 1fr",
                  borderBottom: `1px solid rgba(190,202,188,0.10)`,
                  alignItems: "center",
                }}>
                  <div style={{ padding: "18px 20px" }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: C.onSurface }}>{r.label}</div>
                    <div style={{ fontSize: 10, fontWeight: 600, color: C.outline, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 2 }}>
                      {r.unit} · {r.hint}
                    </div>
                  </div>
                  <div style={{ padding: "12px 18px", borderLeft: `1px solid rgba(190,202,188,0.10)` }}>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={d.value}
                      onChange={e => setField(r.key, "value", e.target.value)}
                      placeholder="—"
                      style={{
                        width: "100%", boxSizing: "border-box",
                        padding: "10px 12px",
                        background: C.surfaceContLowest,
                        border: "1px solid rgba(190,202,188,0.35)",
                        borderRadius: 8,
                        fontSize: 16, fontWeight: 800, color: C.onSurface,
                        outline: "none",
                        fontFamily: "'IBM Plex Mono', monospace",
                        textAlign: "center",
                      }}
                    />
                  </div>
                  <div style={{ padding: "12px 18px", borderLeft: `1px solid rgba(190,202,188,0.10)` }}>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={d.target}
                      onChange={e => setField(r.key, "target", e.target.value)}
                      placeholder={r.defaultTarget}
                      style={{
                        width: "100%", boxSizing: "border-box",
                        padding: "10px 12px",
                        background: C.surface,
                        border: "1px solid rgba(190,202,188,0.25)",
                        borderRadius: 8,
                        fontSize: 14, fontWeight: 700, color: C.onSurfaceVar,
                        outline: "none",
                        fontFamily: "'IBM Plex Mono', monospace",
                        textAlign: "center",
                      }}
                    />
                  </div>
                  <div style={{ padding: "12px 18px", borderLeft: `1px solid rgba(190,202,188,0.10)`, display: "flex", flexDirection: "column", gap: 6, alignItems: "center" }}>
                    <div style={{ fontSize: 18, fontWeight: 900, color: pctColor(pct), fontFamily: "'IBM Plex Mono', monospace" }}>
                      {pct === null ? "—" : `${pct.toFixed(0)}%`}
                    </div>
                    {pct !== null && (
                      <div style={{ width: "100%", height: 6, background: C.surfaceCont, borderRadius: 999, overflow: "hidden" }}>
                        <div style={{
                          height: "100%",
                          width: `${Math.max(0, Math.min(100, pct))}%`,
                          background: pctColor(pct),
                          transition: "width 0.2s",
                        }}/>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Notes */}
          <div style={{ background: C.surfaceContLowest, borderRadius: 12, padding: "16px 20px", border: `1px solid rgba(190,202,188,0.14)` }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: C.outline, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>
              Notes (optional)
            </div>
            <textarea
              value={notes}
              onChange={e => setNotesField(e.target.value)}
              placeholder="Dosage adjustments, supply issues, observed effects on grade…"
              rows={3}
              style={{
                width: "100%", boxSizing: "border-box",
                padding: "10px 12px",
                background: C.surface,
                border: "1px solid rgba(190,202,188,0.35)",
                borderRadius: 8,
                fontSize: 13, fontWeight: 500, color: C.onSurface,
                outline: "none",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                resize: "vertical",
              }}
            />
          </div>

          {/* Status strip */}
          <div style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "10px 16px",
            background: C.surfaceContLow,
            borderRadius: 8,
            fontSize: 12, fontWeight: 600, color: C.onSurfaceVar,
          }}>
            <Icon name={errorMsg ? "error" : "info"} size={16} color={errorMsg ? C.error : C.primary}/>
            <span>
              Measured value ÷ Target × 100 = % shown in the report. Targets are per-entry editable.
            </span>
            {savedMsg && <span style={{ color: C.primary, fontWeight: 700 }}>· {savedMsg}</span>}
            {errorMsg && <span style={{ color: C.error, fontWeight: 700 }}>· {errorMsg}</span>}
          </div>
        </>
      )}
    </div>
  )
}
