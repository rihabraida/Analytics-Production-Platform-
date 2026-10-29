"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { C, todayKey } from "./tokens"
import Icon from "./Icon"
import { useConfirm } from "@/components/ui/ConfirmDialog"

type QualityCol = { key: "bpl" | "co2" | "sio2" | "mgo" | "cd" | "h2o"; label: string; unit: string }

const COLS: QualityCol[] = [
  { key: "bpl",  label: "BPL",  unit: "%"   },
  { key: "co2",  label: "CO2",  unit: "%"   },
  { key: "sio2", label: "SiO2", unit: "%"   },
  { key: "mgo",  label: "MgO",  unit: "%"   },
  { key: "cd",   label: "Cd",   unit: "ppm" },
  { key: "h2o",  label: "H2O",  unit: "%"   },
]

type RowKey = "rawFeed" | "finalProduct" | "expectedFinal"

interface RowDef { key: RowKey; label: string; sub: string }

const ROWS: RowDef[] = [
  { key: "rawFeed",       label: "Brut d'alimentation",       sub: "Raw feed sample" },
  { key: "finalProduct",  label: "Produit fini Global",       sub: "Final product (lab)" },
  { key: "expectedFinal", label: "Expected Final Product",    sub: "Target spec" },
]

type Row = Record<QualityCol["key"], string>

interface QualityState {
  rawFeed: Row
  finalProduct: Row
  expectedFinal: Row
  gainBpl: string
  notes: string
}

function emptyRow(): Row {
  return { bpl: "", co2: "", sio2: "", mgo: "", cd: "", h2o: "" }
}

function emptyState(): QualityState {
  return { rawFeed: emptyRow(), finalProduct: emptyRow(), expectedFinal: emptyRow(), gainBpl: "", notes: "" }
}

interface ApiQualityEntry {
  id: string
  date: string
  rawFeed: Row
  finalProduct: Row
  expectedFinal: Row
  gainBpl: string
  notes: string
  createdByName?: string | null
  updatedAt: string
}

function computeGainBpl(state: QualityState): string {
  const raw = parseFloat(state.rawFeed.bpl.replace(",", "."))
  const fin = parseFloat(state.finalProduct.bpl.replace(",", "."))
  if (isNaN(raw) || isNaN(fin)) return ""
  return (fin - raw).toFixed(2)
}

export default function QualityTab() {
  const { confirm } = useConfirm()
  const dateRef = useRef(todayKey())
  const [state, setState]       = useState<QualityState>(emptyState())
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
        const res = await fetch(`/api/quality-entries?date=${dateRef.current}`, { cache: "no-store" })
        if (!res.ok) throw new Error("load failed")
        const data: ApiQualityEntry | null = await res.json()
        if (!cancelled && data && data.id) {
          setState({
            rawFeed: { ...emptyRow(), ...data.rawFeed },
            finalProduct: { ...emptyRow(), ...data.finalProduct },
            expectedFinal: { ...emptyRow(), ...data.expectedFinal },
            gainBpl: data.gainBpl ?? "",
            notes: data.notes ?? "",
          })
          setRecordId(data.id)
          setSavedAt(data.updatedAt)
          setSavedBy(data.createdByName ?? null)
        }
      } catch (err) {
        console.error("[quality] load failed", err)
        if (!cancelled) flash("err", "Failed to load quality entry — starting blank")
      } finally {
        if (!cancelled) setLoaded(true)
      }
    })()
    return () => { cancelled = true }
  }, [flash])

  const autoGain = useMemo(() => computeGainBpl(state), [state])

  const setCell = useCallback((row: RowKey, col: QualityCol["key"], val: string) => {
    setState(prev => ({ ...prev, [row]: { ...prev[row], [col]: val } }))
    setDirty(true)
  }, [])

  const setGain = useCallback((val: string) => {
    setState(prev => ({ ...prev, gainBpl: val }))
    setDirty(true)
  }, [])

  const setNotes = useCallback((val: string) => {
    setState(prev => ({ ...prev, notes: val }))
    setDirty(true)
  }, [])

  const useAutoGain = useCallback(() => {
    if (!autoGain) return
    setGain(autoGain)
  }, [autoGain, setGain])

  const save = useCallback(async () => {
    setBusy(true)
    try {
      const payload = {
        date: dateRef.current,
        rawFeed: state.rawFeed,
        finalProduct: state.finalProduct,
        expectedFinal: state.expectedFinal,
        gainBpl: state.gainBpl || autoGain,
        notes: state.notes,
      }
      const res = await fetch(`/api/quality-entries`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.message || `Save failed (${res.status})`)
      }
      const data: ApiQualityEntry = await res.json()
      setRecordId(data.id)
      setSavedAt(data.updatedAt)
      setSavedBy(data.createdByName ?? null)
      setDirty(false)
      flash("ok", "Quality entry saved")
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Save failed")
    } finally {
      setBusy(false)
    }
  }, [state, autoGain, flash])

  const clearEntry = useCallback(async () => {
    if (!recordId) {
      setState(emptyState()); setDirty(false); return
    }
    const ok = await confirm({
      title:        "Delete quality entry",
      message:      "Today's quality entry will be permanently removed.",
      confirmLabel: "Delete",
      tone:         "danger",
    })
    if (!ok) return
    try {
      const res = await fetch(`/api/quality-entries/${recordId}`, { method: "DELETE" })
      if (!res.ok && res.status !== 204) throw new Error(`Delete failed (${res.status})`)
      setState(emptyState())
      setRecordId(null)
      setSavedAt(null)
      setSavedBy(null)
      setDirty(false)
      flash("ok", "Quality entry deleted")
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Delete failed")
    }
  }, [recordId, flash, confirm])

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1 }}>Quality Results</h2>
          <p style={{ margin: "8px 0 0", fontSize: 13, color: C.onSurfaceVar, maxWidth: 700 }}>
            Lab analysis for the day — chemistry of raw feed, final product, and target spec. One entry per date; feeds the
            Quality Results section of the daily BBP report.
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
            {busy ? "Saving" : "Save Quality"}
          </button>
        </div>
      </section>

      {!loaded ? (
        <div style={{ padding: 60, display: "flex", justifyContent: "center" }}>
          <span style={{ fontSize: 12, color: C.outline }}>Loading quality entry…</span>
        </div>
      ) : (
        <>
          {/* Quality table */}
          <div style={{ background: C.surfaceContLowest, borderRadius: 16, border: `1px solid rgba(190,202,188,0.14)`, overflow: "hidden" }}>
            {/* Banner */}
            <div style={{
              padding: "14px 24px",
              background: C.primary,
              color: C.white,
              fontSize: 13, fontWeight: 800, letterSpacing: "0.04em", textAlign: "center",
              textTransform: "uppercase",
            }}>
              Quality results — {dateRef.current}
            </div>

            {/* Column headers */}
            <div style={{
              display: "grid",
              gridTemplateColumns: `260px repeat(${COLS.length}, 1fr) 160px`,
              borderBottom: `1px solid rgba(0,97,44,0.20)`,
              background: C.primary,
              color: C.white,
            }}>
              <div style={{ padding: "14px 18px", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Sample
              </div>
              {COLS.map(c => (
                <div key={c.key} style={{ padding: "14px 12px", borderLeft: `1px solid rgba(255,255,255,0.18)`, textAlign: "center" }}>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>{c.label}</div>
                  <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.85, marginTop: 2 }}>{c.unit}</div>
                </div>
              ))}
              <div style={{ padding: "14px 12px", borderLeft: `1px solid rgba(255,255,255,0.18)`, textAlign: "center" }}>
                <div style={{ fontSize: 13, fontWeight: 800 }}>Gain en BPL</div>
                <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.85, marginTop: 2 }}>% pts</div>
              </div>
            </div>

            {/* Three sample rows */}
            {ROWS.map((rowDef, idx) => {
              const isExpected = rowDef.key === "expectedFinal"
              return (
                <div key={rowDef.key} style={{
                  display: "grid",
                  gridTemplateColumns: `260px repeat(${COLS.length}, 1fr) 160px`,
                  borderBottom: `1px solid rgba(190,202,188,0.14)`,
                  background: isExpected ? "rgba(0,97,44,0.06)" : "transparent",
                }}>
                  <div style={{ padding: "16px 18px", display: "flex", flexDirection: "column", justifyContent: "center", background: "#0b3d1b", color: C.white }}>
                    <div style={{ fontSize: 13, fontWeight: 800 }}>{rowDef.label}</div>
                    <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.75, marginTop: 2 }}>{rowDef.sub}</div>
                  </div>
                  {COLS.map(c => (
                    <div key={c.key} style={{ padding: "12px 8px", borderLeft: `1px solid rgba(190,202,188,0.14)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={state[rowDef.key][c.key]}
                        onChange={e => setCell(rowDef.key, c.key, e.target.value)}
                        placeholder="—"
                        style={{
                          width: "100%", maxWidth: 90, boxSizing: "border-box",
                          padding: "10px 8px",
                          background: C.surfaceContLowest,
                          border: "1px solid rgba(190,202,188,0.35)",
                          borderRadius: 8,
                          fontSize: 14, fontWeight: 700, color: C.onSurface,
                          outline: "none",
                          fontFamily: "'IBM Plex Mono', monospace",
                          textAlign: "center",
                        }}
                      />
                    </div>
                  ))}
                  <div style={{
                    padding: "12px 12px",
                    borderLeft: `1px solid rgba(190,202,188,0.14)`,
                    background: idx === 0 || idx === 1 ? "rgba(190,202,188,0.08)" : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {idx === 1 ? (
                      <div style={{ width: "100%", textAlign: "center" }}>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={state.gainBpl}
                          onChange={e => setGain(e.target.value)}
                          placeholder={autoGain || "—"}
                          style={{
                            width: "100%", boxSizing: "border-box",
                            padding: "12px 8px",
                            background: C.surfaceContLowest,
                            border: `1px solid ${state.gainBpl ? C.primary : "rgba(190,202,188,0.35)"}`,
                            borderRadius: 8,
                            fontSize: 22, fontWeight: 900, color: C.onSurface,
                            outline: "none",
                            fontFamily: "'IBM Plex Mono', monospace",
                            textAlign: "center",
                            letterSpacing: "-0.02em",
                          }}
                        />
                        {autoGain && state.gainBpl !== autoGain && (
                          <button
                            onClick={useAutoGain}
                            type="button"
                            style={{
                              marginTop: 6,
                              fontSize: 9, fontWeight: 700, color: C.primary,
                              background: "transparent", border: "none", cursor: "pointer",
                              textTransform: "uppercase", letterSpacing: "0.1em",
                            }}
                          >
                            Use auto: {autoGain}
                          </button>
                        )}
                      </div>
                    ) : (
                      <span style={{ fontSize: 11, color: C.outline, fontStyle: "italic" }}>—</span>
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
              value={state.notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Lab comments, sample-handling notes, suspect readings…"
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
              Saving stores the quality block for <strong>{dateRef.current}</strong>; the daily BBP report will read this entry.
            </span>
            {savedMsg && <span style={{ color: C.primary, fontWeight: 700 }}>· {savedMsg}</span>}
            {errorMsg && <span style={{ color: C.error, fontWeight: 700 }}>· {errorMsg}</span>}
          </div>
        </>
      )}
    </div>
  )
}
