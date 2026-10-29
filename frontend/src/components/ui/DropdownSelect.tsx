"use client"

import { useEffect, useRef, useState } from "react"

const C = {
  surface:      "#ffffff",
  surfaceSoft:  "#f2f4f1",
  onSurface:    "#191c1a",
  onSurfaceVar: "#3f493f",
  outline:      "#6f7a6e",
  outlineVar:   "rgba(190,202,188,0.35)",
  primary:      "#00612c",
  primarySoft:  "rgba(0,97,44,0.08)",
}

export interface DropdownOption {
  value: string
  label: string
}

interface Props {
  value:        string
  onChange:     (v: string) => void
  options:      DropdownOption[]
  placeholder?: string
  size?:        "sm" | "md"
  disabled?:    boolean
  /** Optional uppercase eyebrow label rendered before the value (e.g. "WINDOW") */
  prefix?:      string
  /** Visual variant — "chip" gives a tight inline filter look */
  variant?:     "chip" | "field"
}

export default function DropdownSelect({
  value, onChange, options, placeholder = "Select…",
  size = "md", disabled = false, prefix, variant = "field",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [open,    setOpen]    = useState(false)
  const [focused, setFocused] = useState(false)
  const [active,  setActive]  = useState(0)

  const selected = options.find(o => o.value === value)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onClick)
    return () => document.removeEventListener("mousedown", onClick)
  }, [open])

  useEffect(() => {
    if (!open) return
    setActive(Math.max(0, options.findIndex(o => o.value === value)))
  }, [open, options, value])

  const pick = (v: string) => {
    onChange(v)
    setOpen(false)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (!open && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown")) {
      e.preventDefault(); setOpen(true); return
    }
    if (!open) return
    if (e.key === "Escape")    { setOpen(false); return }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => Math.min(a + 1, options.length - 1)); return }
    if (e.key === "ArrowUp")   { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); return }
    if (e.key === "Enter")     { e.preventDefault(); if (options[active]) pick(options[active].value); return }
  }

  const padY = size === "sm" ? 7 : 10
  const padX = size === "sm" ? 12 : 14
  const fontSize = size === "sm" ? 12 : 13

  const isChip = variant === "chip"

  return (
    <div ref={rootRef} style={{ position: "relative", display: "inline-block" }} onKeyDown={onKey}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => { if (!disabled) setOpen(o => !o) }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          padding: `${padY}px ${padX}px`,
          background: disabled ? C.surfaceSoft : C.surface,
          border: `1px solid ${focused || open ? C.primary : C.outlineVar}`,
          borderRadius: isChip ? 10 : 10,
          fontSize, fontWeight: isChip ? 700 : 600,
          color: selected ? C.onSurface : C.outline,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          cursor: disabled ? "not-allowed" : "pointer",
          outline: "none",
          boxShadow: focused || open ? "0 0 0 3px rgba(0,97,44,0.08)" : "none",
          transition: "border-color 0.15s, box-shadow 0.15s",
          minWidth: isChip ? "auto" : 140,
        }}
      >
        {prefix && (
          <span style={{
            fontSize: 10, fontWeight: 800,
            color: C.outline, letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}>{prefix}</span>
        )}
        <span style={{ flex: 1, textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {selected ? selected.label : placeholder}
        </span>
        <span
          className="material-symbols-outlined"
          style={{
            fontSize: 16, color: C.outline,
            transform: open ? "rotate(180deg)" : "rotate(0)",
            transition: "transform 0.15s",
          }}
        >
          expand_more
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          style={{
            position: "absolute", top: "calc(100% + 6px)", left: 0,
            minWidth: "100%",
            zIndex: 80,
            background: C.surface,
            border: `1px solid ${C.outlineVar}`,
            borderRadius: 10,
            boxShadow: "0 12px 32px rgba(25,28,26,0.12)",
            padding: 4, maxHeight: 280, overflowY: "auto",
            fontFamily: "'Plus Jakarta Sans', sans-serif",
          }}
        >
          {options.map((opt, i) => {
            const sel = opt.value === value
            const hl  = i === active
            return (
              <div
                key={opt.value}
                role="option"
                aria-selected={sel}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(opt.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 7,
                  cursor: "pointer",
                  fontSize: 13, fontWeight: sel ? 700 : 500,
                  color: sel ? C.primary : C.onSurface,
                  background: sel ? C.primarySoft : hl ? C.surfaceSoft : "transparent",
                  whiteSpace: "nowrap",
                  display: "flex", alignItems: "center", gap: 8,
                  transition: "background 0.1s",
                }}
              >
                <span style={{ flex: 1 }}>{opt.label}</span>
                {sel && (
                  <span className="material-symbols-outlined" style={{ fontSize: 14, color: C.primary }}>
                    check
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
