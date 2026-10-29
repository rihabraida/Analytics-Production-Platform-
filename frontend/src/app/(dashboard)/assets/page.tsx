"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import TopBar from "@/components/layout/TopBar"
import { useEquipmentLeaderboard } from "@/lib/hooks/useAnalyticsExtras"
import type { EquipmentLeaderboardItem } from "@/lib/hooks/useAnalyticsExtras"
import { pickAssetImage } from "@/lib/assetTelemetry"
import DropdownSelect from "@/components/ui/DropdownSelect"

type AssetStatus = "operational" | "attention" | "critical" | "offline"

interface Area  { id: string; name: string }
interface ApiEquipment { id: string; name: string; areaId: string }

interface Asset {
  id:           string
  assetCode:    string
  name:         string
  areaName:     string
  status:       AssetStatus
  statusLabel:  string
  liveLabel:    string
  liveIcon:     string
  healthScore:  number
  downtimeHrs:  number
  eventCount:   number
  breakdowns:   number
  imageUrl:     string
}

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
  primaryFixed:      "#99f7ab",
  primaryFixedDim:   "#7eda91",
  tertiary:          "#45584b",
  tertiaryCont:      "#5d7163",
  error:             "#ba1a1a",
  warn:              "#f59e0b",
  white:             "#ffffff",
}

const STATUS_CFG: Record<AssetStatus, { bg: string; color: string }> = {
  operational: { bg: C.primary,             color: C.white },
  attention:   { bg: C.tertiaryCont,         color: C.white },
  critical:    { bg: C.error,                color: C.white },
  offline:     { bg: "rgba(25,28,26,0.60)",  color: C.white },
}

const LIVE_COLOR: Record<string, string> = {
  bolt:    C.primaryFixed,
  warning: "#f5c842",
  error:   "#ff7a7a",
}

function toTitleCase(value: string): string {
  return value.split(" ").filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
}

// Health derives from downtime hours in the last 30 days. 0h → 100, 24h+ → 40.
function deriveStatus(downtimeHrs: number, breakdowns: number): { status: AssetStatus; health: number } {
  const health = Math.max(40, Math.round(100 - Math.min(60, downtimeHrs * 2.5)))
  let status: AssetStatus = "operational"
  if (breakdowns > 0 || health < 60) status = "critical"
  else if (downtimeHrs > 4 || health < 80) status = "attention"
  return { status, health }
}

function statusMeta(status: AssetStatus) {
  switch (status) {
    case "operational": return { label: "Operational",        liveLabel: "Live",      liveIcon: "bolt"    }
    case "attention":   return { label: "Attention Required", liveLabel: "Anomaly",   liveIcon: "warning" }
    case "critical":    return { label: "Critical Failure",   liveLabel: "Emergency", liveIcon: "error"   }
    case "offline":     return { label: "Offline",            liveLabel: "Offline",   liveIcon: "warning" }
  }
}

function Icon({ name, size = 18, color = "currentColor", fill = false }: {
  name: string; size?: number; color?: string; fill?: boolean
}) {
  return (
    <span
      className="material-symbols-outlined"
      style={{
        fontSize: size, color, lineHeight: 1, flexShrink: 0, display: "inline-block",
        fontVariationSettings: fill ? "'FILL' 1, 'wght' 400" : "'FILL' 0, 'wght' 300",
      }}
    >{name}</span>
  )
}

function FilterSelect({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return <DropdownSelect options={options} value={value} onChange={onChange} size="sm"/>
}

function Telemetry({ label, value, unit, pct, color }: {
  label: string; value: string; unit: string; pct: number; color: string
}) {
  return (
    <div style={{ flex: 1, background: C.surfaceContLow, borderRadius: 8, padding: "10px 14px 12px" }}>
      <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: "0 4px", marginBottom: 8 }}>
        <span style={{ fontSize: 8, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: C.onSurfaceVar }}>{label}</span>
        <span style={{ fontSize: 15, fontWeight: 800, color: C.onSurface, letterSpacing: "-0.02em" }}>{value}</span>
        <span style={{ fontSize: 9, fontWeight: 600, color: C.onSurfaceVar }}>{unit}</span>
      </div>
      <div style={{ height: 3, borderRadius: 99, background: `${color}22`, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${Math.min(pct, 100)}%`, background: color, borderRadius: 99 }}/>
      </div>
    </div>
  )
}

function AssetCard({ asset, onOpen }: { asset: Asset; onOpen: () => void }) {
  const [hov, setHov] = useState(false)
  const sc        = STATUS_CFG[asset.status]
  const meta      = statusMeta(asset.status)
  const liveColor = LIVE_COLOR[asset.liveIcon] ?? C.primaryFixed

  const hc = asset.healthScore >= 85 ? C.primary : asset.healthScore >= 60 ? C.tertiary : C.error
  const dc = asset.downtimeHrs <  2 ? C.primary : asset.downtimeHrs <  8 ? C.tertiary : C.error
  const bc = asset.breakdowns  === 0 ? C.primary : asset.breakdowns < 2 ? C.tertiary : C.error

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: C.surfaceContLowest, borderRadius: 12, overflow: "hidden",
        display: "flex", flexDirection: "column",
        boxShadow: hov ? "0 24px 48px -12px rgba(25,28,26,0.10)" : "0 1px 6px rgba(25,28,26,0.05)",
        transition: "box-shadow 0.28s ease, transform 0.28s ease",
        transform: hov ? "translateY(-3px)" : "none",
      }}
    >
      <div style={{ position: "relative", height: 220, overflow: "hidden" }}>
        <img
          src={asset.imageUrl}
          alt={asset.name}
          style={{
            width: "100%", height: "100%", objectFit: "cover", display: "block",
            filter:    hov ? "grayscale(0%)" : "grayscale(100%)",
            transform: hov ? "scale(1.00)"   : "scale(1.05)",
            transition: "filter 0.55s ease, transform 0.55s ease",
          }}
        />
        <div style={{ position: "absolute", top: 14, left: 14, display: "flex", gap: 7, alignItems: "center" }}>
          <span style={{
            padding: "4px 10px", borderRadius: 4, background: sc.bg, color: sc.color,
            fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em",
            fontFamily: "'Plus Jakarta Sans', sans-serif",
          }}>{meta.label}</span>
          <span style={{
            padding: "4px 10px", borderRadius: 4,
            background: "rgba(0,0,0,0.50)", backdropFilter: "blur(8px)", color: C.white,
            fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em",
            fontFamily: "'Plus Jakarta Sans', sans-serif",
          }}>{asset.assetCode}</span>
        </div>
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0, height: "44%",
          background: "linear-gradient(to top, rgba(0,0,0,0.68) 0%, transparent 100%)",
          pointerEvents: "none",
        }}/>
        <div style={{ position: "absolute", bottom: 13, left: 14, right: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: "rgba(255,255,255,0.9)", fontSize: 11, fontWeight: 500 }}>{asset.areaName}</span>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <Icon name={asset.liveIcon} size={13} color={liveColor} fill/>
            <span style={{ color: liveColor, fontSize: 11, fontWeight: 700 }}>{meta.liveLabel}</span>
          </div>
        </div>
      </div>

      <div style={{ padding: "20px 22px 22px", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ flex: 1, paddingRight: 16 }}>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.onSurface, letterSpacing: "-0.03em", lineHeight: 1.2 }}>
              {asset.name}
            </h3>
            <p style={{ margin: "5px 0 0", fontSize: 11, color: C.onSurfaceVar, fontWeight: 400 }}>
              {asset.eventCount} event{asset.eventCount === 1 ? "" : "s"} · last 30 days
            </p>
          </div>
          <div style={{ flexShrink: 0, textAlign: "right" }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "flex-end", gap: 1 }}>
              <span style={{ fontSize: 36, fontWeight: 900, color: hc, letterSpacing: "-0.05em", lineHeight: 1 }}>{asset.healthScore}</span>
              <span style={{ fontSize: 14, fontWeight: 500, color: hc, lineHeight: 1 }}>%</span>
            </div>
            <div style={{ fontSize: 8, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: C.outline, lineHeight: 1.3, marginTop: 2 }}>
              HEALTH<br/>SCORE
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <Telemetry label="Downtime"   value={asset.downtimeHrs.toFixed(1)} unit="h"  pct={(asset.downtimeHrs / 24) * 100} color={dc}/>
          <Telemetry label="Breakdowns" value={String(asset.breakdowns)}     unit=""   pct={(asset.breakdowns  / 5)  * 100} color={bc}/>
        </div>

        <div style={{
          paddingTop: 14, borderTop: `1px solid rgba(190,202,188,0.13)`,
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <div>
            <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: C.outline, marginBottom: 3 }}>
              ASSET ID
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.onSurface }}>{asset.assetCode}</span>
          </div>
          <button
            onClick={onOpen}
            style={{
              background: "none", border: "none", padding: 0, cursor: "pointer",
              fontSize: 11, fontWeight: 800, color: C.primary,
              textTransform: "uppercase", letterSpacing: "0.1em",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
            onMouseEnter={e => e.currentTarget.style.textDecoration = "underline"}
            onMouseLeave={e => e.currentTarget.style.textDecoration = "none"}
          >
            ASSET HISTORY
          </button>
        </div>
      </div>
    </div>
  )
}

function ProvisionModal({ areas, onClose, onCreated }: {
  areas: Area[]; onClose: () => void; onCreated: () => void
}) {
  const [name,   setName]   = useState("")
  const [areaId, setAreaId] = useState<string>(areas[0]?.id ?? "")
  const [busy,   setBusy]   = useState(false)
  const [error,  setError]  = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !areaId) return
    setBusy(true); setError(null)
    try {
      const res = await fetch("/api/equipment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), areaId: Number(areaId) }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.message || "Failed to create asset")
      }
      onCreated()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create asset")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(25,28,26,0.55)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 50, padding: 24,
      }}
    >
      <form
        onClick={e => e.stopPropagation()}
        onSubmit={submit}
        style={{
          background: C.surfaceContLowest, borderRadius: 14, width: "100%", maxWidth: 460,
          padding: "28px 30px", display: "flex", flexDirection: "column", gap: 18,
          boxShadow: "0 24px 48px -12px rgba(25,28,26,0.30)",
        }}
      >
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: C.primary }}>
            Asset Management
          </div>
          <h2 style={{ margin: "4px 0 0", fontSize: 22, fontWeight: 900, letterSpacing: "-0.03em" }}>
            Provision New Asset
          </h2>
        </div>

        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: C.onSurfaceVar, letterSpacing: "0.12em", textTransform: "uppercase" }}>Asset Name</span>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Feed Pump 2"
            autoFocus
            style={{
              border: `1px solid rgba(190,202,188,0.4)`, borderRadius: 8,
              padding: "10px 12px", fontSize: 14, color: C.onSurface, outline: "none",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: C.onSurfaceVar, letterSpacing: "0.12em", textTransform: "uppercase" }}>Area</span>
          <DropdownSelect
            value={areaId}
            onChange={setAreaId}
            options={
              areas.length === 0
                ? [{ value: "", label: "No areas available" }]
                : areas.map(a => ({ value: a.id, label: toTitleCase(a.name) }))
            }
            placeholder="Select area"
          />
        </label>

        {error && (
          <div style={{ fontSize: 12, color: C.error, fontWeight: 600 }}>{error}</div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            style={{
              padding: "10px 18px", background: C.surfaceContLow, color: C.onSurfaceVar,
              border: "none", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >Cancel</button>
          <button
            type="submit"
            disabled={busy || !name.trim() || !areaId}
            style={{
              padding: "10px 20px",
              background: busy ? C.outline : C.primary, color: C.white,
              border: "none", borderRadius: 8, fontSize: 12, fontWeight: 800,
              cursor: busy ? "not-allowed" : "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              boxShadow: "0 4px 16px rgba(0,97,44,0.28)",
            }}
          >{busy ? "Provisioning…" : "Provision"}</button>
        </div>
      </form>
    </div>
  )
}

export default function AssetsPage() {
  const router = useRouter()
  const [areas, setAreas] = useState<Area[]>([])
  const [equipment, setEquipment] = useState<ApiEquipment[]>([])
  const [filterArea,   setFilterArea]   = useState("all")
  const [filterStatus, setFilterStatus] = useState<"all" | AssetStatus>("all")
  const [showProvision, setShowProvision] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const { start, end } = useMemo(() => {
    const now = new Date()
    return { start: new Date(now.getTime() - 30 * 24 * 3_600_000), end: now }
  }, [])

  const leaderboard = useEquipmentLeaderboard({ start, end, limit: 999 })

  useEffect(() => {
    const load = async () => {
      try {
        const [areasRes, equipmentRes] = await Promise.all([
          fetch("/api/areas",      { cache: "no-store" }),
          fetch("/api/equipment",  { cache: "no-store" }),
        ])
        if (!areasRes.ok || !equipmentRes.ok) throw new Error("Failed to load")
        setAreas(await areasRes.json())
        setEquipment(await equipmentRes.json())
      } catch (err) {
        console.error("[Assets] load failed", err)
      }
    }
    load()
  }, [reloadKey])

  const assets: Asset[] = useMemo(() => {
    const areaById = new Map(areas.map(a => [a.id, a.name]))
    const statsById = new Map<string, EquipmentLeaderboardItem>(
      (leaderboard.data?.items ?? []).map(i => [String(i.equipmentId), i]),
    )
    return equipment.map(eq => {
      const stat = statsById.get(eq.id)
      const downtimeHrs = stat?.downtimeHours ?? 0
      const breakdowns  = stat?.breakdownCount ?? 0
      const eventCount  = stat?.eventCount ?? 0
      const { status, health } = deriveStatus(downtimeHrs, breakdowns)
      const meta = statusMeta(status)
      return {
        id:          eq.id,
        assetCode:   `EQ-${String(eq.id).padStart(4, "0")}`,
        name:        toTitleCase(eq.name),
        areaName:    toTitleCase(areaById.get(eq.areaId) ?? `Area ${eq.areaId}`),
        status,
        statusLabel: meta.label,
        liveLabel:   meta.liveLabel,
        liveIcon:    meta.liveIcon,
        healthScore: health,
        downtimeHrs,
        eventCount,
        breakdowns,
        imageUrl:    pickAssetImage(eq.name),
      }
    })
  }, [areas, equipment, leaderboard.data])

  const areaOptions = useMemo(
    () => [{ value: "all", label: "All Areas" }, ...areas.map(a => ({ value: a.id, label: toTitleCase(a.name) }))],
    [areas],
  )
  const statusOptions = [
    { value: "all",          label: "All Statuses" },
    { value: "operational",  label: "Operational" },
    { value: "attention",    label: "Attention Required" },
    { value: "critical",     label: "Critical Failure" },
  ]

  const displayed = assets.filter(a =>
    (filterArea   === "all" || areaOptions.find(o => o.value === filterArea)?.label === a.areaName) &&
    (filterStatus === "all" || a.status === filterStatus),
  )

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface }}>
        <TopBar title="Asset Registry"/>

        <main style={{ padding: "40px 48px", display: "flex", flexDirection: "column", gap: 28 }}>

          <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{
                fontSize: 11, fontWeight: 700, color: C.primary,
                textTransform: "uppercase", letterSpacing: "0.14em",
                fontFamily: "monospace", marginBottom: 6,
              }}>
                Inventory · Live
              </div>
              <h1 style={{ margin: 0, fontSize: 38, fontWeight: 900, letterSpacing: "-0.04em", color: C.onSurface, lineHeight: 1 }}>
                Asset Registry
              </h1>
              <p style={{ margin: "10px 0 0", fontSize: 13, color: C.outline, maxWidth: 640, lineHeight: 1.5 }}>
                Status, downtime, and breakdown counts are computed from logged events in the last 30 days.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => router.push("/assets/leaderboard")}
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "10px 18px",
                  background: C.surfaceContLowest, color: C.onSurfaceVar,
                  border: `1px solid rgba(190,202,188,0.4)`, borderRadius: 8,
                  fontSize: 12, fontWeight: 700,
                  cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
              >
                <Icon name="leaderboard" size={16} color={C.onSurfaceVar}/>
                View Leaderboard
              </button>
              <button
                onClick={() => setShowProvision(true)}
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "10px 22px",
                  background: C.primary, border: "none", borderRadius: 8,
                  fontSize: 12, fontWeight: 700, color: C.white,
                  cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif",
                  boxShadow: "0 4px 16px rgba(0,97,44,0.28)",
                }}
              >
                <Icon name="add" size={16} color={C.white}/>
                Provision Asset
              </button>
            </div>
          </section>

          <div style={{
            background: C.surfaceContLowest,
            borderRadius: 10, padding: "10px 12px",
            display: "flex", alignItems: "center", gap: 8,
            border: `1px solid rgba(190,202,188,0.14)`,
          }}>
            <FilterSelect options={areaOptions}   value={filterArea}   onChange={setFilterArea}/>
            <FilterSelect options={statusOptions} value={filterStatus} onChange={v => setFilterStatus(v as typeof filterStatus)}/>
            <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700, color: C.outline, letterSpacing: "0.12em", textTransform: "uppercase" }}>
              {displayed.length} of {assets.length} assets
            </span>
          </div>

          <section style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 28 }}>
            {displayed.map(a => (
              <AssetCard
                key={a.id}
                asset={a}
                onOpen={() => router.push(`/assets/${a.id}`)}
              />
            ))}

            <div
              onClick={() => setShowProvision(true)}
              style={{
                background: "transparent",
                borderRadius: 12,
                border: `2px dashed rgba(190,202,188,0.38)`,
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                padding: "60px 32px", textAlign: "center",
                cursor: "pointer", minHeight: 280,
                transition: "background 0.18s, border-color 0.18s",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = C.surfaceContLow; e.currentTarget.style.borderColor = C.primaryFixedDim }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent";    e.currentTarget.style.borderColor = "rgba(190,202,188,0.38)" }}
            >
              <div style={{
                width: 62, height: 62, borderRadius: "50%",
                background: C.surfaceContHigh,
                display: "flex", alignItems: "center", justifyContent: "center",
                marginBottom: 18,
              }}>
                <Icon name="add_box" size={30} color={C.onSurfaceVar}/>
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, color: C.onSurface, marginBottom: 8 }}>Provision Asset</div>
              <p style={{ margin: 0, fontSize: 12, color: C.onSurfaceVar, lineHeight: 1.7, maxWidth: 210 }}>
                Register a new piece of equipment into the inventory.
              </p>
            </div>
          </section>
        </main>
      </div>

      {showProvision && (
        <ProvisionModal
          areas={areas}
          onClose={() => setShowProvision(false)}
          onCreated={() => { setReloadKey(k => k + 1); leaderboard.refetch() }}
        />
      )}

      <style>{`
        .material-symbols-outlined {
          font-family: 'Material Symbols Outlined'; font-weight: normal;
          font-style: normal; line-height: 1; letter-spacing: normal;
          text-transform: none; display: inline-block; white-space: nowrap;
          word-wrap: normal; direction: ltr; -webkit-font-smoothing: antialiased;
        }
        ::-webkit-scrollbar { width: 4px }
        ::-webkit-scrollbar-track { background: transparent }
        ::-webkit-scrollbar-thumb { background: #becabc; border-radius: 10px }
      `}</style>
    </>
  )
}
