"use client"

import { STATUS_META, type EventStatus } from "./DowntimeTable"

const C = {
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  outlineVar:        "#becabc",
  primary:           "#00612c",
}

const TIME_USAGES = [
  { value: "PRODUCTIVE",         label: "Productive"          },
  { value: "PLANNED_DOWNTIME",   label: "Planned Downtime"    },
  { value: "UNPLANNED_DOWNTIME", label: "Unplanned Downtime"  },
  { value: "IDLE",               label: "Idle"                },
  { value: "NO_DEMAND",          label: "No Demand"           },
] as const

const STATUS_ORDER: EventStatus[] = [
  "urgent",
  "unscheduled-maintenance",
  "scheduled-maintenance",
  "in-progress",
  "waiting",
  "idle",
  "completed",
]

export interface EventFiltersValue {
  search:     string
  fromDate:   string                          // "YYYY-MM-DD"
  toDate:     string
  statuses:   Set<EventStatus>
  timeUsages: Set<string>
}

export const EMPTY_FILTERS: EventFiltersValue = {
  search:     "",
  fromDate:   "",
  toDate:     "",
  statuses:   new Set(),
  timeUsages: new Set(),
}

interface Props {
  value:    EventFiltersValue
  onChange: (next: EventFiltersValue) => void
  counts?:  Partial<Record<EventStatus, number>>
}

export default function EventFilters({ value, onChange, counts }: Props) {
  const toggleStatus = (s: EventStatus) => {
    const next = new Set(value.statuses)
    if (next.has(s)) next.delete(s); else next.add(s)
    onChange({ ...value, statuses: next })
  }
  const toggleTimeUsage = (t: string) => {
    const next = new Set(value.timeUsages)
    if (next.has(t)) next.delete(t); else next.add(t)
    onChange({ ...value, timeUsages: next })
  }
  const clear = () => onChange({ ...EMPTY_FILTERS, statuses: new Set(), timeUsages: new Set() })

  const activeCount =
    (value.search ? 1 : 0) +
    (value.fromDate ? 1 : 0) +
    (value.toDate ? 1 : 0) +
    value.statuses.size +
    value.timeUsages.size

  return (
    <div style={{
      background: C.surfaceContLowest,
      border: `1px solid rgba(190,202,188,0.18)`,
      borderRadius: 14,
      padding: "14px 16px",
      display: "flex", flexDirection: "column", gap: 12,
      fontFamily: "'Plus Jakarta Sans', sans-serif",
    }}>
      {/* Top row — search + dates + clear */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <div style={{
          flex: "1 1 220px", minWidth: 200,
          display: "flex", alignItems: "center", gap: 8,
          padding: "8px 12px",
          background: C.surfaceContLow, borderRadius: 8,
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 16, color: C.outline }}>search</span>
          <input
            value={value.search}
            onChange={e => onChange({ ...value, search: e.target.value })}
            placeholder="Search area, equipment, description…"
            style={{
              flex: 1, border: "none", outline: "none", background: "transparent",
              fontSize: 13, color: C.onSurface,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          />
        </div>

        <DateField
          label="From"
          value={value.fromDate}
          onChange={v => onChange({ ...value, fromDate: v })}
        />
        <DateField
          label="To"
          value={value.toDate}
          onChange={v => onChange({ ...value, toDate: v })}
        />

        <button
          onClick={clear}
          disabled={activeCount === 0}
          style={{
            padding: "8px 14px",
            background: activeCount === 0 ? C.surfaceContLow : "rgba(186,26,26,0.06)",
            color:      activeCount === 0 ? C.outline        : "#93000a",
            border: "none", borderRadius: 8,
            fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase",
            cursor: activeCount === 0 ? "not-allowed" : "pointer",
            display: "inline-flex", alignItems: "center", gap: 6,
            fontFamily: "'Plus Jakarta Sans', sans-serif",
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>filter_alt_off</span>
          Clear {activeCount > 0 ? `(${activeCount})` : ""}
        </button>
      </div>

      {/* Status pills */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        <span style={pillsLabel}>Status</span>
        {STATUS_ORDER.map(s => {
          const meta = STATUS_META[s]
          const active = value.statuses.has(s)
          const count = counts?.[s] ?? 0
          return (
            <button
              key={s}
              type="button"
              onClick={() => toggleStatus(s)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "5px 10px", borderRadius: 999,
                background: active ? meta.bg : "transparent",
                border: `1px solid ${active ? meta.dot : "rgba(190,202,188,0.4)"}`,
                color: active ? meta.text : C.onSurfaceVar,
                fontSize: 11, fontWeight: 700, letterSpacing: "0.04em",
                cursor: "pointer",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                transition: "all 0.12s",
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: meta.dot }}/>
              {meta.label}
              <span style={{
                fontSize: 10, fontWeight: 800, color: active ? meta.text : C.outline,
                fontFamily: "'IBM Plex Mono', monospace", opacity: 0.85,
              }}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Time-usage pills */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        <span style={pillsLabel}>Time Usage</span>
        {TIME_USAGES.map(tu => {
          const active = value.timeUsages.has(tu.value)
          return (
            <button
              key={tu.value}
              type="button"
              onClick={() => toggleTimeUsage(tu.value)}
              style={{
                padding: "5px 10px", borderRadius: 999,
                background: active ? "rgba(0,97,44,0.08)" : "transparent",
                border: `1px solid ${active ? C.primary : "rgba(190,202,188,0.4)"}`,
                color: active ? C.primary : C.onSurfaceVar,
                fontSize: 11, fontWeight: 700,
                cursor: "pointer",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                transition: "all 0.12s",
              }}
            >
              {tu.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function DateField({ label, value, onChange }: {
  label:    string
  value:    string
  onChange: (v: string) => void
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "8px 12px",
      background: C.surfaceContLow, borderRadius: 8,
      cursor: "pointer", position: "relative",
    }}>
      <span className="material-symbols-outlined" style={{ fontSize: 16, color: C.outline }}>event</span>
      <span style={{ fontSize: 11, fontWeight: 700, color: C.outline, letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</span>
      <input
        type="date"
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          border: "none", outline: "none", background: "transparent",
          fontSize: 12, fontWeight: 600, color: value ? C.onSurface : C.outline,
          fontFamily: "'IBM Plex Mono', monospace",
          width: 130,
        }}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear date"
          style={{
            border: "none", background: "transparent", padding: 0, cursor: "pointer",
            display: "inline-flex",
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 14, color: C.outline }}>close</span>
        </button>
      )}
    </div>
  )
}

const pillsLabel: React.CSSProperties = {
  fontSize: 9, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase",
  color: C.outline, marginRight: 6,
}
