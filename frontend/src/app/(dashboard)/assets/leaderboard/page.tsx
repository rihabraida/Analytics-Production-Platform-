"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import TopBar from "@/components/layout/TopBar"
import { useEquipmentLeaderboard } from "@/lib/hooks/useAnalyticsExtras"
import type { EquipmentLeaderboardItem } from "@/lib/hooks/useAnalyticsExtras"
import DropdownSelect from "@/components/ui/DropdownSelect"

const C = {
  surface:           "#f8faf6",
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  primary:           "#00612c",
  tertiary:          "#45584b",
  error:             "#ba1a1a",
  warn:              "#f59e0b",
}

type Tier = "elite" | "stable" | "watch" | "risk"
const TIER_META: Record<Tier, { label: string; color: string; min: number }> = {
  elite:  { label: "Elite",   color: C.primary,  min: 90 },
  stable: { label: "Stable",  color: "#0ea5e9",  min: 75 },
  watch:  { label: "Watch",   color: C.warn,     min: 60 },
  risk:   { label: "At Risk", color: C.error,    min: 0  },
}

interface ApiArea { id: string; name: string }
interface ApiEquipment { id: string; name: string; areaId: string }

interface RankedAsset {
  id: string
  assetCode: string
  name: string
  areaName: string
  downtimeHrs: number
  breakdowns: number
  eventCount: number
  performance: number
  tier: Tier
}

function toTitleCase(value: string): string {
  return value.split(" ").filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
}

function tierOf(perf: number): Tier {
  if (perf >= TIER_META.elite.min)  return "elite"
  if (perf >= TIER_META.stable.min) return "stable"
  if (perf >= TIER_META.watch.min)  return "watch"
  return "risk"
}

function computePerformance(downtimeHrs: number, breakdowns: number): number {
  const availability = Math.max(0, ((720 - downtimeHrs) / 720) * 100)
  const penalty = Math.min(25, breakdowns * 5)
  return Math.max(0, Math.min(100, availability - penalty))
}

function Icon({ name, size = 16, color = "currentColor" }: { name: string; size?: number; color?: string }) {
  return <span className="material-symbols-outlined" style={{ fontSize: size, color, lineHeight: 1, display: "inline-block" }}>{name}</span>
}

export default function LeaderboardPage() {
  const router = useRouter()
  const [areas, setAreas]         = useState<ApiArea[]>([])
  const [equipment, setEquipment] = useState<ApiEquipment[]>([])
  const [filterArea, setFilterArea] = useState<string>("all")
  const [filterTier, setFilterTier] = useState<"all" | Tier>("all")

  const { start, end } = useMemo(() => {
    const now = new Date()
    return { start: new Date(now.getTime() - 30 * 24 * 3_600_000), end: now }
  }, [])

  const leaderboard = useEquipmentLeaderboard({ start, end, limit: 999 })

  useEffect(() => {
    const load = async () => {
      try {
        const [a, e] = await Promise.all([
          fetch("/api/areas",      { cache: "no-store" }),
          fetch("/api/equipment",  { cache: "no-store" }),
        ])
        if (!a.ok || !e.ok) throw new Error("Failed to load")
        setAreas(await a.json())
        setEquipment(await e.json())
      } catch (err) {
        console.error("[Leaderboard] load failed", err)
      }
    }
    load()
  }, [])

  const ranked: RankedAsset[] = useMemo(() => {
    const areaById = new Map(areas.map(a => [a.id, a.name]))
    const statsById = new Map<string, EquipmentLeaderboardItem>(
      (leaderboard.data?.items ?? []).map(i => [String(i.equipmentId), i]),
    )
    return equipment
      .map(eq => {
        const stat = statsById.get(eq.id)
        const downtimeHrs = stat?.downtimeHours ?? 0
        const breakdowns  = stat?.breakdownCount ?? 0
        const eventCount  = stat?.eventCount ?? 0
        const performance = computePerformance(downtimeHrs, breakdowns)
        return {
          id: eq.id,
          assetCode: `EQ-${String(eq.id).padStart(4, "0")}`,
          name: toTitleCase(eq.name),
          areaName: toTitleCase(areaById.get(eq.areaId) ?? `Area ${eq.areaId}`),
          downtimeHrs, breakdowns, eventCount, performance,
          tier: tierOf(performance),
        }
      })
      .sort((a, b) => b.performance - a.performance)
  }, [areas, equipment, leaderboard.data])

  const areaOptions = useMemo(
    () => [{ value: "all", label: "All Areas" }, ...areas.map(a => ({ value: a.id, label: toTitleCase(a.name) }))],
    [areas],
  )
  const tierOptions: { value: "all" | Tier; label: string }[] = [
    { value: "all",    label: "All Tiers" },
    { value: "elite",  label: "Elite (≥90)" },
    { value: "stable", label: "Stable (75–89)" },
    { value: "watch",  label: "Watch (60–74)" },
    { value: "risk",   label: "At Risk (<60)" },
  ]

  const displayed = ranked.filter(a => {
    const areaName = areaOptions.find(o => o.value === filterArea)?.label
    const areaOk = filterArea === "all" || areaName === a.areaName
    const tierOk = filterTier === "all" || a.tier === filterTier
    return areaOk && tierOk
  })

  const tierCounts = ranked.reduce<Record<Tier, number>>(
    (acc, a) => { acc[a.tier]++; return acc },
    { elite: 0, stable: 0, watch: 0, risk: 0 },
  )
  const topScore   = ranked[0]?.performance ?? 0
  const avgScore   = ranked.length ? ranked.reduce((s, a) => s + a.performance, 0) / ranked.length : 0
  const worstScore = ranked[ranked.length - 1]?.performance ?? 0

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface, color: C.onSurface }}>
        <TopBar title="Performance Leaderboard"/>

        <main style={{ padding: "32px 48px 64px", display: "flex", flexDirection: "column", gap: 24 }}>

          <Link href="/assets" style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            fontSize: 11, fontWeight: 700, color: C.onSurfaceVar,
            textTransform: "uppercase", letterSpacing: "0.14em", textDecoration: "none",
          }}>
            <Icon name="chevron_left" size={16}/>
            Asset Registry
          </Link>

          {/* ── Header + KPI summary ── */}
          <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24 }}>
            <div>
              <div style={{
                fontSize: 11, fontWeight: 800, color: C.primary,
                textTransform: "uppercase", letterSpacing: "0.16em", fontFamily: "monospace", marginBottom: 6,
              }}>
                30-Day Composite Score
              </div>
              <h1 style={{ margin: 0, fontSize: 36, fontWeight: 900, letterSpacing: "-0.04em", lineHeight: 1 }}>
                Performance Leaderboard
              </h1>
              <p style={{ margin: "10px 0 0", fontSize: 13, color: C.outline, maxWidth: 640, lineHeight: 1.5 }}>
                Composite = availability minus a breakdown penalty (5 pts per breakdown, capped at 25). Sorted high → low.
              </p>
            </div>
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 0,
              background: C.surfaceContLowest, borderRadius: 12,
              border: "1px solid rgba(190,202,188,0.25)", padding: "12px 4px",
            }}>
              {[
                { label: "TOP",   value: topScore,   color: C.primary },
                { label: "MEAN",  value: avgScore,   color: C.tertiary },
                { label: "WORST", value: worstScore, color: worstScore < 70 ? C.error : C.tertiary },
              ].map((kpi, i) => (
                <div key={kpi.label} style={{
                  padding: "0 22px",
                  borderRight: i < 2 ? "1px solid #edeeeb" : "none",
                  textAlign: "center",
                }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: C.outline, letterSpacing: "0.16em" }}>{kpi.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: kpi.color, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
                    {kpi.value.toFixed(0)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ── Tier band ── */}
          <section style={{
            background: C.surfaceContLowest, borderRadius: 14,
            border: `1px solid rgba(190,202,188,0.22)`,
            padding: "10px 12px",
            display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8,
          }}>
            {(Object.keys(TIER_META) as Tier[]).map(t => {
              const m = TIER_META[t]
              const n = tierCounts[t]
              const active = filterTier === t
              return (
                <button
                  key={t}
                  onClick={() => setFilterTier(active ? "all" : t)}
                  style={{
                    background: active ? `${m.color}1f` : "transparent",
                    border: `1px solid ${active ? m.color : "transparent"}`,
                    padding: "10px 14px", borderRadius: 10,
                    display: "flex", alignItems: "center", gap: 12, cursor: "pointer",
                    fontFamily: "'Plus Jakarta Sans', sans-serif", textAlign: "left",
                  }}
                >
                  <span style={{
                    width: 10, height: 10, borderRadius: "50%", background: m.color, flexShrink: 0,
                    boxShadow: `0 0 0 4px ${m.color}22`,
                  }}/>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: C.onSurface, letterSpacing: "0.04em", textTransform: "uppercase" }}>{m.label}</div>
                    <div style={{ fontSize: 10, fontWeight: 600, color: C.outline, marginTop: 1 }}>
                      {t === "risk" ? "<60" : t === "watch" ? "60–74" : t === "stable" ? "75–89" : "≥90"} score
                    </div>
                  </div>
                  <span style={{
                    fontSize: 20, fontWeight: 900, color: m.color, fontVariantNumeric: "tabular-nums",
                  }}>{n}</span>
                </button>
              )
            })}
          </section>

          {/* ── Filter bar ── */}
          <div style={{
            background: C.surfaceContLowest,
            borderRadius: 10, padding: "10px 12px",
            display: "flex", alignItems: "center", gap: 8,
            border: `1px solid rgba(190,202,188,0.14)`,
          }}>
            <DropdownSelect
              value={filterArea}
              onChange={setFilterArea}
              options={areaOptions}
              size="sm"
            />
            <DropdownSelect
              value={filterTier}
              onChange={v => setFilterTier(v as typeof filterTier)}
              options={tierOptions}
              size="sm"
            />
            <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700, color: C.outline, letterSpacing: "0.12em", textTransform: "uppercase" }}>
              {displayed.length} of {ranked.length} ranked
            </span>
          </div>

          {/* ── Ranked list ── */}
          <section style={{
            background: C.surfaceContLowest, borderRadius: 16,
            border: `1px solid rgba(190,202,188,0.25)`, overflow: "hidden",
          }}>
            {displayed.length === 0 ? (
              <div style={{ padding: 60, textAlign: "center", color: C.outline, fontSize: 13 }}>
                No equipment matches the current filters.
              </div>
            ) : displayed.map((a, i) => {
              const tier = TIER_META[a.tier]
              const globalRank = ranked.findIndex(x => x.id === a.id) + 1
              return (
                <div
                  key={a.id}
                  onClick={() => router.push(`/assets/${a.id}`)}
                  style={{
                    padding: "16px 24px", display: "grid",
                    gridTemplateColumns: "44px 1fr 320px 100px 90px",
                    gap: 16, alignItems: "center",
                    borderBottom: i < displayed.length - 1 ? "1px solid #edeeeb" : "none",
                    cursor: "pointer", transition: "background 0.12s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = C.surfaceContLow}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: globalRank <= 3 ? C.onSurface : C.surfaceContLow,
                    color: globalRank <= 3 ? C.surfaceContLowest : C.onSurfaceVar,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 14, fontWeight: 900, fontFamily: "monospace", fontVariantNumeric: "tabular-nums",
                  }}>{String(globalRank).padStart(2, "0")}</div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: C.onSurface, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {a.name}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: C.outline, marginTop: 3 }}>
                      {a.areaName} · {a.assetCode}
                    </div>
                  </div>

                  <div>
                    <div style={{ height: 8, borderRadius: 999, background: C.surfaceContLow, overflow: "hidden" }}>
                      <div style={{
                        width: `${a.performance}%`, height: "100%",
                        background: `linear-gradient(90deg, ${tier.color}, ${tier.color}cc)`,
                        borderRadius: 999, transition: "width 0.5s ease",
                      }}/>
                    </div>
                    <div style={{
                      marginTop: 5, display: "flex", justifyContent: "space-between",
                      fontSize: 10, fontWeight: 700, color: C.outline, fontFamily: "monospace", fontVariantNumeric: "tabular-nums",
                    }}>
                      <span>{a.downtimeHrs.toFixed(1)}h down</span>
                      <span>{a.breakdowns} brkdwn · {a.eventCount} evt</span>
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: 24, fontWeight: 900, color: tier.color, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>
                      {a.performance.toFixed(0)}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: tier.color, marginLeft: 2 }}>%</span>
                  </div>

                  <span style={{
                    fontSize: 9, fontWeight: 800, letterSpacing: "0.12em", textAlign: "center",
                    padding: "5px 9px", borderRadius: 999, background: `${tier.color}1a`, color: tier.color, textTransform: "uppercase",
                  }}>{tier.label}</span>
                </div>
              )
            })}
          </section>
        </main>
      </div>

      <style>{`
        .material-symbols-outlined {
          font-family: 'Material Symbols Outlined'; font-weight: normal;
          font-style: normal; line-height: 1; letter-spacing: normal;
          text-transform: none; display: inline-block; white-space: nowrap;
          word-wrap: normal; direction: ltr; -webkit-font-smoothing: antialiased;
        }
      `}</style>
    </>
  )
}
