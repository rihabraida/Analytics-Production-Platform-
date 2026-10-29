"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { C, todayKey } from "./tokens"
import Icon from "./Icon"
import { useConfirm } from "@/components/ui/ConfirmDialog"
import DropdownSelect from "@/components/ui/DropdownSelect"

const EQUIPMENT = [
  { key: "ST110", label: "ST110", sublabel: "Stacker — Pile 110" },
  { key: "SL130", label: "SL130", sublabel: "Stacker Lavé — Pile 130" },
  { key: "RL2",   label: "RL2",   sublabel: "Reclaimer 2"          },
] as const

type EquipmentKey = typeof EQUIPMENT[number]["key"]

const PRODUCT_TYPES = [
  { value: "TBT", label: "TBT" },
  { value: "TBH", label: "TBH" },
  { value: "TBS", label: "TBS" },
  { value: "MIX", label: "Mixte" },
] as const

type ProductType = typeof PRODUCT_TYPES[number]["value"]

interface Reading {
  type:      ProductType
  totalizer: string
}

interface StockEntry {
  id:       string
  time:     string
  readings: Record<EquipmentKey, Reading>
  saved:    boolean
  serverId: number | null
}

function emptyReading(): Reading {
  return { type: "TBT", totalizer: "" }
}

function emptyEntry(time: string): StockEntry {
  const readings = {} as Record<EquipmentKey, Reading>
  for (const e of EQUIPMENT) readings[e.key] = emptyReading()
  return {
    id: typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2),
    time,
    readings,
    saved: false,
    serverId: null,
  }
}

interface ApiStockEntry {
  id:       string
  date:     string
  time:     string
  readings: Record<string, { type: string; totalizer: string }>
}

function fromApi(row: ApiStockEntry): StockEntry {
  const readings = {} as Record<EquipmentKey, Reading>
  for (const e of EQUIPMENT) {
    const r = row.readings?.[e.key]
    readings[e.key] = r
      ? { type: (r.type as ProductType) ?? "TBT", totalizer: String(r.totalizer ?? "") }
      : emptyReading()
  }
  return {
    id: `srv-${row.id}`,
    serverId: Number(row.id),
    time: row.time,
    readings,
    saved: true,
  }
}

function nowHHMM(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

function TypeSelect({ value, onChange, disabled }: {
  value: ProductType; onChange: (v: ProductType) => void; disabled?: boolean
}) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline, marginBottom: 4 }}>
        Type
      </div>
      <div style={{ width: "100%" }}>
        <DropdownSelect
          value={value}
          onChange={v => onChange(v as ProductType)}
          options={PRODUCT_TYPES.map(t => ({ value: t.value, label: t.label }))}
          size="sm"
          disabled={disabled}
        />
      </div>
    </div>
  )
}

function TotalizerInput({ value, onChange, delta }: {
  value: string; onChange: (v: string) => void; delta?: number
}) {
  const [focused, setFocused] = useState(false)
  const num = parseFloat(value)
  const hasValue = !isNaN(num)
  const negativeDelta = delta !== undefined && delta < 0

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline }}>
          Totalizer
        </span>
        {delta !== undefined && hasValue && (
          <span style={{
            fontSize: 9, fontWeight: 700,
            padding: "2px 6px", borderRadius: 4,
            background: negativeDelta ? C.errorContainer : "rgba(0,97,44,0.08)",
            color: negativeDelta ? C.error : C.primary,
          }}>
            {negativeDelta ? "RESET" : `+${delta.toFixed(0)}t`}
          </span>
        )}
      </div>
      <div style={{ position: "relative" }}>
        <input
          type="number"
          inputMode="decimal"
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="0"
          style={{
            width: "100%", boxSizing: "border-box",
            padding: "9px 30px 9px 12px",
            background: focused ? C.white : C.surfaceContLowest,
            border: `1px solid ${focused ? C.primary : "rgba(190,202,188,0.35)"}`,
            borderRadius: 8,
            fontSize: 13, fontWeight: 600, color: C.onSurface,
            outline: "none",
            fontFamily: "'IBM Plex Mono', monospace",
            transition: "all 0.15s",
          }}
        />
        <span style={{
          position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
          fontSize: 10, fontWeight: 700, color: C.outline, pointerEvents: "none",
        }}>
          t
        </span>
      </div>
    </div>
  )
}

function TimeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="time"
      value={value}
      onChange={e => onChange(e.target.value)}
      style={{
        width: "100%", boxSizing: "border-box",
        padding: "10px 12px",
        background: C.surfaceContLowest,
        border: "1px solid rgba(190,202,188,0.35)",
        borderRadius: 8,
        fontSize: 18, fontWeight: 800,
        color: C.onSurface,
        outline: "none",
        fontFamily: "'IBM Plex Mono', monospace",
        letterSpacing: "-0.02em",
      }}
    />
  )
}

export default function StockLogTab() {
  const { confirm } = useConfirm()
  const [entries, setEntries]     = useState<StockEntry[]>([])
  const [loaded, setLoaded]       = useState(false)
  const [savedMsg, setSavedMsg]   = useState("")
  const [errorMsg, setErrorMsg]   = useState("")
  const [busyIds, setBusyIds]     = useState<Set<string>>(new Set())
  const dateRef = useRef(todayKey())

  const showSaved = useCallback((msg: string) => {
    setSavedMsg(msg); setErrorMsg("")
    setTimeout(() => setSavedMsg(""), 2500)
  }, [])
  const showError = useCallback((msg: string) => {
    setErrorMsg(msg); setSavedMsg("")
    setTimeout(() => setErrorMsg(""), 4500)
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`/api/stock-entries?date=${dateRef.current}`, { cache: "no-store" })
        const data: ApiStockEntry[] = await res.json()
        if (!cancelled && Array.isArray(data)) {
          setEntries(data.map(fromApi))
        }
      } catch (err) {
        console.error("[stock] load failed", err)
        if (!cancelled) showError("Failed to load entries — working in local mode")
      } finally {
        if (!cancelled) setLoaded(true)
      }
    })()
    return () => { cancelled = true }
  }, [showError])

  const sorted = useMemo(
    () => [...entries].sort((a, b) => a.time.localeCompare(b.time)),
    [entries],
  )

  const totals = useMemo(() => {
    const result = {} as Record<EquipmentKey, number>
    for (const e of EQUIPMENT) result[e.key] = 0
    for (const e of EQUIPMENT) {
      const series = sorted
        .map(r => parseFloat(r.readings[e.key].totalizer))
        .filter(n => !isNaN(n))
      for (let i = 1; i < series.length; i++) {
        const d = series[i] - series[i - 1]
        if (d > 0) result[e.key] += d
      }
    }
    return result
  }, [sorted])

  const deltas = useMemo(() => {
    const map = new Map<string, Partial<Record<EquipmentKey, number>>>()
    for (const e of EQUIPMENT) {
      let prev: number | null = null
      for (const row of sorted) {
        const cur = parseFloat(row.readings[e.key].totalizer)
        if (isNaN(cur)) continue
        if (prev !== null) {
          const m = map.get(row.id) ?? {}
          m[e.key] = cur - prev
          map.set(row.id, m)
        }
        prev = cur
      }
    }
    return map
  }, [sorted])

  const grandTotal = Object.values(totals).reduce((a, b) => a + b, 0)
  const lastTime   = sorted.length > 0 ? sorted[sorted.length - 1].time : "—"

  const addEntry = useCallback(() => {
    setEntries(prev => [...prev, emptyEntry(nowHHMM())])
  }, [])

  const setBusy = (id: string, on: boolean) => setBusyIds(prev => {
    const next = new Set(prev); on ? next.add(id) : next.delete(id); return next
  })

  const saveEntry = useCallback(async (id: string) => {
    const row = entries.find(e => e.id === id)
    if (!row) return
    setBusy(id, true)
    try {
      const payload = {
        date: dateRef.current,
        time: row.time,
        readings: Object.fromEntries(
          EQUIPMENT.map(e => [e.key, row.readings[e.key]]),
        ),
      }
      const url = row.serverId ? `/api/stock-entries/${row.serverId}` : `/api/stock-entries`
      const method = row.serverId ? "PATCH" : "POST"
      const body = row.serverId ? JSON.stringify({ time: payload.time, readings: payload.readings }) : JSON.stringify(payload)
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.message || `Save failed (${res.status})`)
      }
      const data: ApiStockEntry = await res.json()
      setEntries(prev => prev.map(e =>
        e.id === id
          ? { ...e, saved: true, serverId: Number(data.id) }
          : e,
      ))
      showSaved(`Row saved · ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Save failed"
      showError(msg)
    } finally {
      setBusy(id, false)
    }
  }, [entries, showSaved, showError])

  const unlockEntry = useCallback((id: string) => {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, saved: false } : e))
  }, [])

  const updateTime = useCallback((id: string, t: string) => {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, time: t, saved: false } : e))
  }, [])

  const updateReading = useCallback((id: string, key: EquipmentKey, field: keyof Reading, val: string) => {
    setEntries(prev => prev.map(e =>
      e.id !== id ? e : {
        ...e,
        readings: { ...e.readings, [key]: { ...e.readings[key], [field]: val } },
        saved: false,
      },
    ))
  }, [])

  const clearAll = useCallback(async () => {
    const ok = await confirm({
      title:        "Clear today's entries",
      message:      "All stock entries for today will be removed. This cannot be undone.",
      confirmLabel: "Clear all",
      tone:         "danger",
    })
    if (!ok) return
    const persisted = entries.filter(e => e.serverId !== null)
    try {
      await Promise.all(persisted.map(e =>
        fetch(`/api/stock-entries/${e.serverId}`, { method: "DELETE" }),
      ))
      setEntries([])
      showSaved("All entries cleared")
    } catch (err) {
      console.error("[stock] clear failed", err)
      showError("Failed to clear all entries")
    }
  }, [entries, showSaved, showError, confirm])

  const submitDay = useCallback(async () => {
    const dirty = entries.filter(e => !e.saved)
    for (const row of dirty) {
      await saveEntry(row.id)
    }
    showSaved(`Day report ready — ${sorted.length} entries, ${grandTotal.toFixed(0)} t total`)
  }, [entries, sorted.length, grandTotal, saveEntry, showSaved])

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Header strip */}
      <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1 }}>Stock Production Log</h2>
          <p style={{ margin: "8px 0 0", fontSize: 13, color: C.onSurfaceVar, maxWidth: 620 }}>
            Operators add a totalizer reading per equipment whenever they want during operation. Production
            is computed from the deltas between consecutive readings and feeds the daily BBP report.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={clearAll}
            disabled={entries.length === 0}
            style={{
              padding: "10px 16px",
              background: "transparent",
              border: `1px solid rgba(190,202,188,0.5)`,
              borderRadius: 8,
              fontSize: 12, fontWeight: 700, color: entries.length === 0 ? C.outlineVar : C.onSurfaceVar,
              cursor: entries.length === 0 ? "not-allowed" : "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              textTransform: "uppercase", letterSpacing: "0.08em",
            }}
          >
            Clear All
          </button>
          <button
            onClick={submitDay}
            disabled={entries.length === 0}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "10px 18px",
              background: entries.length === 0 ? C.surfaceContHigh : C.primary,
              border: "none", borderRadius: 8,
              fontSize: 12, fontWeight: 800, color: entries.length === 0 ? C.outline : C.white,
              cursor: entries.length === 0 ? "not-allowed" : "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              textTransform: "uppercase", letterSpacing: "0.08em",
              boxShadow: entries.length === 0 ? "none" : "0 4px 16px rgba(0,97,44,0.25)",
            }}
          >
            <Icon name="send" size={14} color={entries.length === 0 ? C.outline : C.white}/>
            Submit Day Report
          </button>
        </div>
      </section>

      {/* KPI strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14 }}>
        {[
          { label: "Entries Today",  value: String(entries.length), unit: "",  icon: "edit_note",   accent: C.primary },
          { label: "Last Reading",   value: lastTime,                unit: "",  icon: "schedule",    accent: C.primary },
          ...EQUIPMENT.map(e => ({
            label: `${e.key} Total`,
            value: totals[e.key].toFixed(0),
            unit: "t",
            icon: "inventory_2",
            accent: C.primary,
          })),
        ].map(k => (
          <div key={k.label} style={{ background: C.surfaceContLowest, borderRadius: 12, padding: "16px 18px", border: `1px solid rgba(190,202,188,0.14)` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline }}>{k.label}</span>
              <Icon name={k.icon} size={15} color={k.accent}/>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
              <span style={{ fontSize: 26, fontWeight: 900, letterSpacing: "-0.04em", color: C.onSurface, fontFamily: "'IBM Plex Mono', monospace" }}>
                {k.value || "—"}
              </span>
              {k.unit && <span style={{ fontSize: 12, fontWeight: 500, color: C.onSurfaceVar }}>{k.unit}</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Stock log table */}
      <div style={{ background: C.surfaceContLowest, borderRadius: 16, border: `1px solid rgba(190,202,188,0.14)`, overflow: "hidden" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "140px repeat(3, 1fr) 120px",
          borderBottom: `1px solid rgba(190,202,188,0.20)`,
          background: C.surfaceContLow,
        }}>
          <div style={{ padding: "16px 20px" }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: C.primary, letterSpacing: "-0.01em" }}>TIME</div>
            <div style={{ fontSize: 9, fontWeight: 600, color: C.outline, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 2 }}>Reading at</div>
          </div>
          {EQUIPMENT.map(e => (
            <div key={e.key} style={{ padding: "16px 18px", borderLeft: `1px solid rgba(190,202,188,0.16)` }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: C.onSurface, letterSpacing: "-0.01em" }}>{e.label}</div>
              <div style={{ fontSize: 9, fontWeight: 600, color: C.outline, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 2 }}>{e.sublabel}</div>
            </div>
          ))}
          <div style={{ padding: "16px 18px", borderLeft: `1px solid rgba(190,202,188,0.16)`, textAlign: "center" }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: C.onSurface }}>Action</div>
          </div>
        </div>

        {loaded && sorted.length === 0 && (
          <div style={{ padding: "60px 20px", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <Icon name="inbox" size={42} color={C.outlineVar}/>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.onSurfaceVar }}>No entries yet</div>
            <div style={{ fontSize: 12, color: C.outline }}>Click <strong>Add Entry</strong> below to log your first totalizer reading.</div>
          </div>
        )}
        {!loaded && (
          <div style={{ padding: "60px 20px", display: "flex", justifyContent: "center" }}>
            <span style={{ fontSize: 12, color: C.outline }}>Loading entries…</span>
          </div>
        )}

        {sorted.map(row => {
          const rowDeltas = deltas.get(row.id) ?? {}
          return (
            <div key={row.id} style={{
              display: "grid",
              gridTemplateColumns: "140px repeat(3, 1fr) 120px",
              borderBottom: `1px solid rgba(190,202,188,0.10)`,
              borderLeft: row.saved ? `3px solid ${C.primary}` : `3px solid transparent`,
              background: row.saved ? "rgba(0,97,44,0.015)" : "transparent",
              transition: "border-color 0.18s, background 0.18s",
            }}>
              <div style={{ padding: "20px 16px", display: "flex", alignItems: "flex-start" }}>
                <TimeInput value={row.time} onChange={t => updateTime(row.id, t)}/>
              </div>

              {EQUIPMENT.map(e => (
                <div key={e.key} style={{ padding: "20px 18px", borderLeft: `1px solid rgba(190,202,188,0.10)` }}>
                  <TypeSelect
                    value={row.readings[e.key].type}
                    onChange={v => updateReading(row.id, e.key, "type", v)}
                  />
                  <TotalizerInput
                    value={row.readings[e.key].totalizer}
                    onChange={v => updateReading(row.id, e.key, "totalizer", v)}
                    delta={rowDeltas[e.key]}
                  />
                </div>
              ))}

              <div style={{
                padding: "20px 18px",
                borderLeft: `1px solid rgba(190,202,188,0.10)`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                {row.saved ? (
                  <button
                    onClick={() => unlockEntry(row.id)}
                    title="Click to re-edit this row"
                    style={{
                      display: "flex", alignItems: "center", gap: 6,
                      padding: "8px 14px",
                      background: "rgba(0,97,44,0.10)",
                      color: C.primary,
                      border: `1px solid rgba(0,97,44,0.18)`,
                      borderRadius: 8,
                      fontSize: 11, fontWeight: 800,
                      cursor: "pointer",
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      textTransform: "uppercase", letterSpacing: "0.08em",
                    }}
                  >
                    <Icon name="check_circle" size={13} color={C.primary} fill/>
                    Saved
                  </button>
                ) : (
                  <button
                    onClick={() => saveEntry(row.id)}
                    disabled={busyIds.has(row.id)}
                    style={{
                      display: "flex", alignItems: "center", gap: 6,
                      padding: "8px 14px",
                      background: busyIds.has(row.id) ? C.surfaceContHigh : C.primary,
                      color: busyIds.has(row.id) ? C.outline : C.white,
                      border: "none", borderRadius: 8,
                      fontSize: 11, fontWeight: 800,
                      cursor: busyIds.has(row.id) ? "not-allowed" : "pointer",
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      textTransform: "uppercase", letterSpacing: "0.08em",
                      boxShadow: busyIds.has(row.id) ? "none" : "0 2px 8px rgba(0,97,44,0.22)",
                    }}
                  >
                    <Icon name={busyIds.has(row.id) ? "sync" : "save"} size={13} color={busyIds.has(row.id) ? C.outline : C.white}/>
                    {busyIds.has(row.id) ? "Saving" : "Save"}
                  </button>
                )}
              </div>
            </div>
          )
        })}

        {sorted.length > 1 && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "140px repeat(3, 1fr) 120px",
            background: "rgba(0,97,44,0.04)",
            borderTop: `2px solid rgba(0,97,44,0.2)`,
          }}>
            <div style={{ padding: "16px 20px" }}>
              <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline }}>Daily total</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: C.primary, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>
                {grandTotal.toFixed(0)}<span style={{ fontSize: 11, fontWeight: 700, color: C.outline, marginLeft: 4 }}>t</span>
              </div>
            </div>
            {EQUIPMENT.map(e => (
              <div key={e.key} style={{ padding: "16px 18px", borderLeft: `1px solid rgba(190,202,188,0.16)` }}>
                <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.outline }}>{e.key} produced</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: C.onSurface, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>
                  {totals[e.key].toFixed(0)}<span style={{ fontSize: 11, fontWeight: 700, color: C.outline, marginLeft: 4 }}>t</span>
                </div>
              </div>
            ))}
            <div style={{ borderLeft: `1px solid rgba(190,202,188,0.16)` }}/>
          </div>
        )}

        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "16px 24px",
          background: C.surfaceContLow,
          borderTop: `1px solid rgba(190,202,188,0.20)`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Icon name={errorMsg ? "error" : "info"} size={16} color={errorMsg ? C.error : C.primary}/>
            <span style={{ fontSize: 12, fontWeight: 500, color: C.onSurfaceVar }}>
              Each <strong>Save</strong> persists the row to the server. Submit Day Report flushes any unsaved rows.
            </span>
            {savedMsg && (
              <span style={{ fontSize: 12, fontWeight: 700, color: C.primary }}>· {savedMsg}</span>
            )}
            {errorMsg && (
              <span style={{ fontSize: 12, fontWeight: 700, color: C.error }}>· {errorMsg}</span>
            )}
          </div>
          <button
            onClick={addEntry}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "10px 22px", background: C.primary,
              border: "none", borderRadius: 8,
              fontSize: 12, fontWeight: 800, color: C.white,
              cursor: "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              textTransform: "uppercase", letterSpacing: "0.08em",
              boxShadow: "0 4px 16px rgba(0,97,44,0.25)",
            }}
          >
            <Icon name="add" size={15} color={C.white}/>
            Add Entry
          </button>
        </div>
      </div>
    </div>
  )
}
