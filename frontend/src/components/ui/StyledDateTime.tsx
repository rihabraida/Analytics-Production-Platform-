"use client"

import { useRef, useState } from "react"

const C = {
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  onSurface:         "#191c1a",
  outline:           "#6f7a6e",
  primary:           "#00612c",
}

interface Props {
  value:        string                 // "YYYY-MM-DDTHH:mm"
  onChange:     (v: string) => void
  min?:         string
  max?:         string
  placeholder?: string
  disabled?:    boolean
}

function formatDisplay(v: string): string {
  if (!v) return ""
  const d = new Date(v)
  if (isNaN(d.getTime())) return v
  return d.toLocaleString("en-US", {
    month: "short", day: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  })
}

export default function StyledDateTime({
  value, onChange, min, max,
  placeholder = "Pick date & time",
  disabled = false,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  const [hover,   setHover]   = useState(false)

  const open = () => {
    if (disabled) return
    const el = inputRef.current
    if (!el) return
    if (typeof el.showPicker === "function") {
      try { el.showPicker(); return } catch {/* fall through */}
    }
    el.focus()
  }

  const display = formatDisplay(value)

  return (
    <div
      onClick={open}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        position: "relative",
        display: "flex", alignItems: "center", gap: 10,
        boxSizing: "border-box", width: "100%",
        padding: "12px 14px",
        background: disabled ? C.surfaceContLow : C.surfaceContLowest,
        border: `1px solid ${focused ? C.primary : hover && !disabled ? "rgba(190,202,188,0.65)" : "rgba(190,202,188,0.35)"}`,
        borderRadius: 10,
        boxShadow: focused ? "0 0 0 3px rgba(0,97,44,0.08)" : "none",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "border-color 0.15s, box-shadow 0.15s",
        userSelect: "none",
      }}
    >
      <span
        className="material-symbols-outlined"
        style={{
          fontSize: 18,
          color: focused ? C.primary : C.outline,
          flexShrink: 0,
        }}
      >
        event
      </span>

      <span style={{
        flex: 1, minWidth: 0,
        fontSize: 14,
        fontWeight: display ? 600 : 400,
        color: display ? C.onSurface : C.outline,
        fontFamily: display ? "'IBM Plex Mono', monospace" : "'Plus Jakarta Sans', sans-serif",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        letterSpacing: display ? "-0.01em" : 0,
      }}>
        {display || placeholder}
      </span>

      {value && !disabled && (
        <button
          type="button"
          aria-label="Clear"
          onClick={e => { e.stopPropagation(); onChange("") }}
          style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 22, height: 22, borderRadius: 6,
            border: "none", background: "transparent", cursor: "pointer",
            flexShrink: 0,
          }}
          onMouseEnter={e => (e.currentTarget.style.background = "rgba(190,202,188,0.35)")}
          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 14, color: C.outline }}>close</span>
        </button>
      )}

      <span
        className="material-symbols-outlined"
        style={{
          fontSize: 18, color: C.outline, flexShrink: 0,
          transition: "transform 0.15s",
          transform: focused ? "rotate(180deg)" : "rotate(0)",
        }}
      >
        expand_more
      </span>

      {/* The real datetime input — visually hidden but still receives the picker.
          Sits over the trigger so it captures keyboard focus and showPicker() works. */}
      <input
        ref={inputRef}
        type="datetime-local"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={e => onChange(e.target.value)}
        tabIndex={disabled ? -1 : 0}
        style={{
          position: "absolute", inset: 0, width: "100%", height: "100%",
          opacity: 0,
          border: "none", outline: "none",
          background: "transparent",
          cursor: disabled ? "not-allowed" : "pointer",
          padding: 0, margin: 0,
          /* let clicks fall through to the wrapper (which calls showPicker) so the
             custom clear button and chevron stay interactive. The input still
             receives Tab focus + onChange when the picker fires. */
          pointerEvents: "none",
          color: "transparent",
        }}
      />
    </div>
  )
}
