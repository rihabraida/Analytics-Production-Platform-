"use client"

import { useMemo, useState } from "react"
import TopBar               from "@/components/layout/TopBar"
import AvailabilityGauge    from "@/components/analytics/AvailabilityGauge"
import ReliabilityCard      from "@/components/analytics/ReliabilityCard"
import WaterfallChart       from "@/components/analytics/WaterfallChart"
import TimeUsageTreemap     from "@/components/analytics/TimeUsageTreemap"
import LossPareto           from "@/components/analytics/LossPareto"
import AreaDowntimeChart    from "@/components/analytics/AreaDowntimeChart"
import ProductionAnalytics  from "@/components/analytics/ProductionAnalytics"
import QualityAnalytics     from "@/components/analytics/QualityAnalytics"
import { A }                from "@/components/analytics/palette"
import { useAnalytics }     from "@/lib/hooks/useAnalytics"
import { useTimeUsageTree, usePareto } from "@/lib/hooks/useAnalyticsExtras"
import { useRecentStock, useRecentQuality } from "@/lib/hooks/useProductionAnalytics"
import DropdownSelect from "@/components/ui/DropdownSelect"

const PERIODS = [
  { label: "Last 24 Hours", hours: 24,        groupBy: "day"   as const },
  { label: "Last 7 Days",   hours: 24 * 7,    groupBy: "day"   as const },
  { label: "Last 30 Days",  hours: 24 * 30,   groupBy: "week"  as const },
  { label: "Last 90 Days",  hours: 24 * 90,   groupBy: "week"  as const },
] as const

export default function AnalyticsPage() {
  const [periodLabel, setPeriodLabel] = useState<typeof PERIODS[number]["label"]>("Last 7 Days")
  const [search, setSearch] = useState("")

  const { start, end, groupBy, periodHours } = useMemo(() => {
    const period = PERIODS.find(p => p.label === periodLabel) ?? PERIODS[1]
    const now = new Date()
    return {
      end: now,
      start: new Date(now.getTime() - period.hours * 3_600_000),
      groupBy: period.groupBy,
      periodHours: period.groupBy === "day" ? 24 : period.groupBy === "week" ? 168 : 720,
    }
  }, [periodLabel])

  const filters = { start, end }

  const analytics   = useAnalytics({ start, end, groupBy })
  const treeQuery   = useTimeUsageTree(filters)
  const paretoQuery = usePareto(filters)
  const stockQuery  = useRecentStock()
  const qualityQ    = useRecentQuality()

  const analyticsData = analytics.data
  const treeData      = treeQuery.data
  const paretoData    = paretoQuery.data

  const kpis = analyticsData?.kpis
  const calendarHours = analyticsData?.meta.calendarHours ?? 0

  const operatingHours = useMemo(() => {
    if (!analyticsData) return 0
    const tu = analyticsData.timeUsageBreakdown
    return Math.max(0, calendarHours - tu.reduce((s, b) => b.timeUsage !== "PRODUCTIVE" ? s + b.hours : s, 0))
  }, [analyticsData, calendarHours])

  const isLoading = analytics.isLoading || treeQuery.isLoading || paretoQuery.isLoading
  const isError   = analytics.isError   || treeQuery.isError   || paretoQuery.isError

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700;800&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: A.surface, color: A.ink }}>

        <TopBar
          title="Analytics"
          search={{ value: search, onChange: setSearch, placeholder: "Search equipment, reasons..." }}
        />

        <div style={{ padding: "26px 40px 56px", display: "flex", flexDirection: "column", gap: 20 }}>

          {/* ── Header ─────────────────────────────────────────────── */}
          <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24, flexWrap: "wrap" }}>
            <div>
              <div style={{
                fontSize: 11, fontWeight: 700, color: A.primary,
                textTransform: "uppercase", letterSpacing: "0.16em",
                fontFamily: "'IBM Plex Mono', monospace", marginBottom: 6,
              }}>
                Reliability · Losses · Production
              </div>
              <h1 style={{ margin: 0, fontSize: 28, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
                Plant Performance Analytics
              </h1>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: A.inkDim, maxWidth: 640, lineHeight: 1.5 }}>
                Deep analysis layer — reliability, time-loss breakdown, area distribution, and production/quality
                derived from the stock & lab inputs.
              </p>
            </div>

            <PeriodSelect value={periodLabel} onChange={setPeriodLabel}/>
          </header>

          {/* ── Loading / error ────────────────────────────────────── */}
          {isLoading && <Note tone="info" msg="Loading analytics…"/>}
          {isError   && <Note tone="error" msg="Failed to load analytics. Check that the backend is running on port 3001."/>}

          {!isLoading && !isError && analyticsData && treeData && (
            <>
              {/* ── L1 · Availability gauge + Reliability sparklines ── */}
              <SectionLabel>Headline Performance</SectionLabel>
              <section style={{ display: "grid", gridTemplateColumns: "1.55fr 1fr", gap: 20 }}>
                <AvailabilityGauge
                  value={kpis?.availability ?? 0}
                  calendarHours={calendarHours}
                  operatingHours={operatingHours}
                  downtimeHours={kpis?.totalDowntimeHours ?? 0}
                />
                <ReliabilityCard
                  mtbf={kpis?.mtbf ?? null}
                  mttr={kpis?.mttr ?? null}
                  failureCount={kpis?.failureCount ?? 0}
                  mtbfTrend={analyticsData.timeSeries.map(p => Math.max(0, periodHours - p.UNPLANNED_DOWNTIME)).slice(-14)}
                  mttrTrend={analyticsData.timeSeries.map(p => p.UNPLANNED_DOWNTIME).slice(-14)}
                />
              </section>

              {/* ── L2 · Time usage: Waterfall + Allocation side-by-side ── */}
              <SectionLabel>Time Usage</SectionLabel>
              <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                <WaterfallChart   tree={treeData.tree} height={320}/>
                <TimeUsageTreemap tree={treeData.tree} height={320}/>
              </section>

              {/* ── L3 · Downtime root cause: Pareto + Area ──────── */}
              <SectionLabel>Downtime Root-Cause</SectionLabel>
              <section style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 20 }}>
                {paretoData && <LossPareto items={paretoData.items} totalHours={paretoData.totalHours}/>}
                <AreaDowntimeChart tree={treeData.tree}/>
              </section>

              {/* ── L4 · Production & Quality (separate, from stock/lab data) ── */}
              <SectionLabel>Production &amp; Quality</SectionLabel>
              <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                <ProductionAnalytics entries={stockQuery.data ?? []} start={start} end={end}/>
                <QualityAnalytics    entries={qualityQ.data    ?? []} start={start} end={end}/>
              </section>
            </>
          )}

          <footer style={{ textAlign: "center", marginTop: 8 }}>
            <p style={{ fontSize: 10, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.2em", color: "rgba(63,73,63,0.22)", margin: 0 }}>
              OCP IndustrOps Analytics — Reliability, Losses, Production
            </p>
          </footer>
        </div>
      </div>
    </>
  )
}

function PeriodSelect({ value, onChange }: {
  value: typeof PERIODS[number]["label"]
  onChange: (v: typeof PERIODS[number]["label"]) => void
}) {
  return (
    <DropdownSelect
      value={value}
      onChange={v => onChange(v as typeof PERIODS[number]["label"])}
      options={PERIODS.map(p => ({ value: p.label, label: p.label }))}
      size="sm"
      variant="chip"
      prefix="WINDOW"
    />
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "4px 0 -8px" }}>
      <span style={{
        fontSize: 10.5, fontWeight: 800,
        textTransform: "uppercase", letterSpacing: "0.18em",
        color: A.inkMuted, fontFamily: "'IBM Plex Mono', monospace",
      }}>{children}</span>
      <span style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${A.border}, transparent 80%)` }}/>
    </div>
  )
}

function Note({ tone, msg }: { tone: "info" | "error"; msg: string }) {
  const isErr = tone === "error"
  return (
    <div style={{
      padding: 22, borderRadius: 12, fontSize: 13,
      background: isErr ? A.errorSoft : A.card,
      color:      isErr ? "#93000a"  : A.inkDim,
      border: isErr ? "none" : `1px solid ${A.border}`,
    }}>{msg}</div>
  )
}
