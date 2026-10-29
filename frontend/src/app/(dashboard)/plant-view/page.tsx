"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import GlobalPlantSchema from "@/components/plant/GlobalPlantSchema"
import { AREA_LAYOUTS, statusForArea } from "@/components/plant/layouts"
import type { EquipmentNode, EquipmentStatus } from "@/components/plant/PlantSchema"
import { useActiveEvents, buildEventIndex, type ActiveEvent } from "@/lib/hooks/useActiveEvents"

// Three-state colour scheme tied to live event state:
//   - "stopped"     → red    — an active, urgent downtime event is open
//   - "maintenance" → yellow — an active maintenance event is open
//   - "running"     → green  — no active event (resolved / nominal)
// "idle" is kept in the type so we don't break consumers, but it shares the
// running treatment because there is no longer a separate visual class.
const STATUS_META: Record<EquipmentStatus, { color: string; label: string; bg: string; tint: string }> = {
  running:     { color: "#16a34a", label: "Running",     bg: "rgba(22,163,74,0.10)",   tint: "#ecfdf5" },
  maintenance: { color: "#f59e0b", label: "Maintenance", bg: "rgba(245,158,11,0.10)",  tint: "#fffbeb" },
  stopped:     { color: "#dc2626", label: "Active event", bg: "rgba(220,38,38,0.10)",  tint: "#fef2f2" },
  idle:        { color: "#16a34a", label: "Running",     bg: "rgba(22,163,74,0.10)",   tint: "#ecfdf5" },
}

function Icon({ name, size = 18, color = "currentColor", fill = false }: {
  name: string; size?: number; color?: string; fill?: boolean
}) {
  return (
    <span className="material-symbols-outlined" style={{
      fontSize: size, color, lineHeight: 1, flexShrink: 0, display: "inline-block",
      fontVariationSettings: fill ? "'FILL' 1, 'wght' 500" : "'FILL' 0, 'wght' 400",
    }}>{name}</span>
  )
}

function fmtDuration(minutes: number | null): string {
  if (minutes == null) return "—"
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60), m = minutes % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit",
  })
}

export default function PlantViewPage() {
  const eventsQuery = useActiveEvents()
  const activeEvents = eventsQuery.data ?? []

  // Build event index from raw layouts (ids + tags), independent of status.
  const eventIndex = useMemo(
    () => buildEventIndex(activeEvents, AREA_LAYOUTS),
    [activeEvents],
  )

  // Live events drive status. Equipment with no open event is "running"
  // (green) — completed events don't surface anywhere on the synoptic.
  const areas = useMemo(() => AREA_LAYOUTS.map(area => ({
    ...area,
    equipment: area.equipment.map(eq => {
      const ev = eventIndex.get(`${area.slug}/${eq.id}`)
      const status: EquipmentStatus = ev
        ? (ev.status === "maintenance" ? "maintenance" : "stopped")
        : "running"
      return { ...eq, status } as EquipmentNode
    }),
  })), [eventIndex])

  // Whole-plant totals — we only display Running / Active event / Maintenance.
  const totals = useMemo(() => {
    const t = { running: 0, stopped: 0, maintenance: 0 }
    areas.forEach(a => a.equipment.forEach(eq => {
      if (eq.status === "stopped" || eq.status === "maintenance") t[eq.status]++
      else t.running++
    }))
    return t
  }, [areas])

  const [selected, setSelected] = useState<{ areaSlug: string; eq: EquipmentNode } | null>(null)
  const selectedEvent: ActiveEvent | null = selected
    ? eventIndex.get(`${selected.areaSlug}/${selected.eq.id}`) ?? null
    : null

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        height: "100vh",
        background: "#f4f6f1",
        color: "#161a16",
        display: "flex", flexDirection: "column",
        overflow: "hidden",
      }}>
        {/* Slim chrome */}
        <header style={{
          flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
          padding: "10px 18px",
          background: "#ffffff",
          borderBottom: "1px solid rgba(190,202,188,0.30)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#0e3d22" }}/>
            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: "#0e3d22" }}>
              Live Plant Synoptic — Benguerir
            </span>
            {eventsQuery.isLoading && (
              <span style={{ fontSize: 11, fontWeight: 600, color: "#6f7a6e", marginLeft: 8 }}>
                Loading events…
              </span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {([
              { key: "stopped",     label: "Active event", count: totals.stopped,     color: STATUS_META.stopped.color },
              { key: "maintenance", label: "Maintenance",  count: totals.maintenance, color: STATUS_META.maintenance.color },
              { key: "running",     label: "Running",      count: totals.running,     color: STATUS_META.running.color },
            ] as const).map(s => (
              <div key={s.key} style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "6px 12px", background: "#fff", borderRadius: 999,
                border: "1px solid rgba(190,202,188,0.32)",
              }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: s.color }}/>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: "#3f493f", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  {s.label}
                </span>
                <span style={{ fontSize: 12, fontWeight: 800, fontFamily: "'IBM Plex Mono', monospace", color: s.color }}>
                  {s.count}
                </span>
              </div>
            ))}
          </div>
        </header>

        {/* Canvas */}
        <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
          <GlobalPlantSchema
            areas={areas}
            onEquipmentClick={(areaSlug, eq) => setSelected({ areaSlug, eq })}
          />
        </div>

        {/* Equipment detail modal */}
        {selected && (
          <EquipmentModal
            areaSlug={selected.areaSlug}
            eq={selected.eq}
            event={selectedEvent}
            onClose={() => setSelected(null)}
          />
        )}
      </div>
    </>
  )
}

function EquipmentModal({
  areaSlug, eq, event, onClose,
}: {
  areaSlug: string
  eq: EquipmentNode
  event: ActiveEvent | null
  onClose: () => void
}) {
  const meta = STATUS_META[eq.status]
  const hasDowntime = event && (event.status === "stopped" || event.status === "maintenance")
  const startedMin = event
    ? Math.max(0, Math.round((Date.now() - new Date(event.from).getTime()) / 60_000))
    : null

  return (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
      style={{
        position: "fixed", inset: 0, zIndex: 100,
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 20,
        background: "rgba(20,30,22,0.36)",
        backdropFilter: "blur(8px)",
        animation: "plant-fade-in 0.12s ease-out",
      }}
    >
      <div style={{
        background: "#fff",
        width: "min(520px, 100%)",
        borderRadius: 18,
        boxShadow: "0 24px 48px rgba(15,30,20,0.22)",
        border: "1px solid rgba(190,202,188,0.30)",
        overflow: "hidden",
        animation: "plant-pop 0.16s cubic-bezier(0.4,0,0.2,1)",
      }}>
        {/* Header */}
        <div style={{
          padding: "20px 22px 16px",
          background: meta.tint,
          borderBottom: `1px solid ${meta.color}33`,
          display: "flex", alignItems: "flex-start", gap: 14,
        }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
            background: meta.bg,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Icon name="precision_manufacturing" size={22} color={meta.color} fill/>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: 10, fontWeight: 800,
              letterSpacing: "0.16em", color: meta.color,
              textTransform: "uppercase", marginBottom: 4,
            }}>
              {areaSlug}
            </div>
            <h3 style={{
              margin: 0, fontSize: 18, fontWeight: 800,
              color: "#161a16", letterSpacing: "-0.02em",
            }}>
              {eq.tag}
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#3f493f" }}>
              {eq.label}
            </p>
          </div>

          <div style={{
            padding: "6px 12px",
            background: meta.bg,
            color: meta.color,
            borderRadius: 999,
            fontSize: 11, fontWeight: 800, letterSpacing: "0.08em",
            textTransform: "uppercase",
            display: "flex", alignItems: "center", gap: 6,
            flexShrink: 0,
          }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: meta.color }}/>
            {meta.label}
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 32, height: 32, borderRadius: 10, border: "none",
              background: "rgba(255,255,255,0.7)", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0, marginLeft: 6,
            }}
          >
            <Icon name="close" size={16} color="#3a443a"/>
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "18px 22px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
          {hasDowntime ? (
            <>
              <div style={{
                padding: "12px 14px",
                background: meta.tint,
                border: `1px solid ${meta.color}33`,
                borderRadius: 12,
                display: "flex", alignItems: "center", gap: 10,
              }}>
                <Icon name={event.status === "stopped" ? "block" : "build"} size={18} color={meta.color}/>
                <div style={{ flex: 1, fontSize: 12, color: "#3f493f", lineHeight: 1.5 }}>
                  <strong style={{ color: meta.color, fontWeight: 800 }}>Active downtime event</strong>
                  {event.reason && (
                    <> · reason <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700 }}>{event.reason}</span></>
                  )}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Info label="Started"  value={fmtTime(event.from)}/>
                <Info label="Elapsed"  value={fmtDuration(startedMin)}/>
                <Info label="Logged by" value={event.createdByName ?? "—"}/>
                <Info label="Time usage" value={event.timeUsage ?? "—"}/>
              </div>

              {event.description && (
                <div>
                  <Label>Description</Label>
                  <p style={{
                    margin: "6px 0 0", fontSize: 13, color: "#1b1c1c", lineHeight: 1.5,
                    background: "#f7f8f5", padding: "10px 12px", borderRadius: 10,
                    border: "1px solid rgba(190,202,188,0.25)",
                  }}>{event.description}</p>
                </div>
              )}
            </>
          ) : (
            <div style={{
              padding: "16px 14px",
              background: "#f7f8f5",
              border: "1px solid rgba(190,202,188,0.25)",
              borderRadius: 12,
              fontSize: 13, color: "#3f493f", textAlign: "center",
              lineHeight: 1.55,
            }}>
              No active downtime event for this equipment.<br/>
              <span style={{ fontSize: 11, color: "#6f7a6e" }}>
                Open the asset's analytics page for historical performance.
              </span>
            </div>
          )}

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
            <Link
              href={`/assets?q=${encodeURIComponent(eq.tag)}`}
              style={{
                display: "inline-flex", alignItems: "center", gap: 7,
                padding: "10px 18px", borderRadius: 10,
                background: "#fff",
                color: "#00612c",
                border: "1px solid rgba(0,97,44,0.30)",
                fontSize: 12, fontWeight: 700,
                textDecoration: "none",
                letterSpacing: "0.04em", textTransform: "uppercase",
              }}
            >
              <Icon name="analytics" size={15} color="#00612c"/>
              Asset analytics
            </Link>
            {hasDowntime && (
              <Link
                href={`/logbook`}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 7,
                  padding: "10px 18px", borderRadius: 10,
                  background: "#00612c",
                  color: "#fff",
                  fontSize: 12, fontWeight: 700,
                  textDecoration: "none",
                  letterSpacing: "0.04em", textTransform: "uppercase",
                  boxShadow: "0 4px 14px rgba(0,97,44,0.25)",
                }}
              >
                <Icon name="event_note" size={15} color="#fff"/>
                View event
              </Link>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes plant-fade-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes plant-pop {
          from { opacity: 0; transform: translateY(8px) scale(0.97) }
          to   { opacity: 1; transform: translateY(0)   scale(1)    }
        }
      `}</style>
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 800, color: "#6f7a6e",
      letterSpacing: "0.12em", textTransform: "uppercase",
    }}>{children}</div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div style={{
      padding: "10px 12px",
      background: "#f7f8f5",
      border: "1px solid rgba(190,202,188,0.25)",
      borderRadius: 10,
    }}>
      <Label>{label}</Label>
      <div style={{
        fontSize: 13, fontWeight: 700, color: "#161a16",
        marginTop: 4, fontFamily: "'Plus Jakarta Sans', sans-serif",
        wordBreak: "break-word",
      }}>{value}</div>
    </div>
  )
}
