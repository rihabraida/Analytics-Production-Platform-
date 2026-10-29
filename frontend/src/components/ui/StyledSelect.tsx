"use client"

import { useEffect, useMemo, useRef, useState } from "react"

const C = {
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  surfaceContHigh:   "#e7e9e5",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  outlineVar:        "#becabc",
  primary:           "#00612c",
  primaryFixed:      "#99f7ab",
}

export interface SelectOption {
  value: string
  label: string
  sub?: string
}

interface Props {
  value:        string
  onChange:     (value: string) => void
  options:      SelectOption[]
  placeholder?: string
  searchable?:  boolean
  disabled?:    boolean
  emptyText?:   string
}

export default function StyledSelect({
  value, onChange, options,
  placeholder = "Select…",
  searchable = true,
  disabled = false,
  emptyText = "No options",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef  = useRef<HTMLDivElement>(null)

  const [open,    setOpen]    = useState(false)
  const [query,   setQuery]   = useState("")
  const [focused, setFocused] = useState(false)
  const [active,  setActive]  = useState(0)

  const selected = options.find(o => o.value === value)

  const filtered = useMemo(() => {
    if (!query.trim()) return options
    const q = query.trim().toLowerCase()
    return options.filter(o =>
      o.label.toLowerCase().includes(q) || (o.sub ?? "").toLowerCase().includes(q),
    )
  }, [options, query])

  // Click-outside to close
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
        setQuery("")
      }
    }
    document.addEventListener("mousedown", onClick)
    return () => document.removeEventListener("mousedown", onClick)
  }, [open])

  // Focus search input when opening
  useEffect(() => {
    if (open && searchable) {
      const t = setTimeout(() => inputRef.current?.focus(), 0)
      return () => clearTimeout(t)
    }
  }, [open, searchable])

  // Scroll active option into view
  useEffect(() => {
    if (!open || !listRef.current) return
    const el = listRef.current.querySelector<HTMLElement>(`[data-i="${active}"]`)
    el?.scrollIntoView({ block: "nearest" })
  }, [active, open])

  const pick = (v: string) => {
    onChange(v)
    setOpen(false)
    setQuery("")
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault()
      setOpen(true)
      return
    }
    if (!open) return
    if (e.key === "Escape") { setOpen(false); setQuery(""); return }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => Math.min(a + 1, filtered.length - 1)); return }
    if (e.key === "ArrowUp")   { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); return }
    if (e.key === "Enter")     { e.preventDefault(); if (filtered[active]) pick(filtered[active].value); return }
  }

  return (
    <div ref={rootRef} style={{ position: "relative" }} onKeyDown={onKey}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return
          setOpen(o => !o)
          setActive(0)
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: "100%", boxSizing: "border-box",
          display: "flex", alignItems: "center", gap: 10,
          padding: "12px 14px",
          background: disabled ? C.surfaceContLow : C.surfaceContLowest,
          border: `1px solid ${focused || open ? C.primary : "rgba(190,202,188,0.35)"}`,
          borderRadius: 10,
          fontSize: 14,
          color: selected ? C.onSurface : C.outline,
          textAlign: "left",
          cursor: disabled ? "not-allowed" : "pointer",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          outline: "none",
          boxShadow: focused || open ? "0 0 0 3px rgba(0,97,44,0.08)" : "none",
          transition: "border-color 0.15s, box-shadow 0.15s",
        }}
      >
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {selected ? selected.label : placeholder}
        </span>
        <span
          className="material-symbols-outlined"
          style={{
            fontSize: 18, color: C.outline,
            transform: open ? "rotate(180deg)" : "rotate(0)",
            transition: "transform 0.15s",
          }}
        >
          expand_more
        </span>
      </button>

      {/* Popover */}
      {open && (
        <div
          style={{
            position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, zIndex: 50,
            background: C.surfaceContLowest,
            border: `1px solid rgba(190,202,188,0.35)`,
            borderRadius: 10,
            boxShadow: "0 12px 32px rgba(25,28,26,0.12)",
            overflow: "hidden",
            display: "flex", flexDirection: "column",
            maxHeight: 320,
          }}
        >
          {searchable && (
            <div style={{ padding: 8, borderBottom: `1px solid rgba(190,202,188,0.25)` }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                background: C.surfaceContLow, borderRadius: 8,
                padding: "8px 12px",
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 16, color: C.outline }}>search</span>
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={e => { setQuery(e.target.value); setActive(0) }}
                  placeholder="Search…"
                  style={{
                    flex: 1, border: "none", background: "transparent",
                    outline: "none", fontSize: 13, color: C.onSurface,
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => { setQuery(""); inputRef.current?.focus() }}
                    style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer", display: "flex" }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 14, color: C.outline }}>close</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div ref={listRef} style={{ overflowY: "auto", padding: 4 }} className="styled-select-list">
            {filtered.length === 0 ? (
              <div style={{ padding: "20px 14px", fontSize: 12, color: C.outline, textAlign: "center" }}>
                {emptyText}
              </div>
            ) : filtered.map((opt, i) => {
              const sel = opt.value === value
              const hl  = i === active
              return (
                <div
                  key={opt.value}
                  data-i={i}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(opt.value)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "9px 12px", borderRadius: 8,
                    cursor: "pointer",
                    background: sel ? "rgba(0,97,44,0.08)" : hl ? C.surfaceContLow : "transparent",
                    transition: "background 0.1s",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 13,
                      fontWeight: sel ? 700 : 500,
                      color: sel ? C.primary : C.onSurface,
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {opt.label}
                    </div>
                    {opt.sub && (
                      <div style={{
                        fontSize: 10, color: C.outline,
                        marginTop: 2, fontFamily: "'IBM Plex Mono', monospace",
                        textTransform: "uppercase", letterSpacing: "0.06em",
                      }}>
                        {opt.sub}
                      </div>
                    )}
                  </div>
                  {sel && (
                    <span className="material-symbols-outlined" style={{ fontSize: 16, color: C.primary }}>
                      check
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <style>{`
        .styled-select-list::-webkit-scrollbar{width:6px}
        .styled-select-list::-webkit-scrollbar-track{background:transparent}
        .styled-select-list::-webkit-scrollbar-thumb{background:#becabc;border-radius:10px}
      `}</style>
    </div>
  )
}
