"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams } from "next/navigation"

import CoverSection           from "@/components/reports/sections/CoverSection"
import QualitySection         from "@/components/reports/sections/QualitySection"
import ProductionSection      from "@/components/reports/sections/ProductionSection"
import EventsHistorySection   from "@/components/reports/sections/EventsHistorySection"
import TimeUsageModelSection  from "@/components/reports/sections/TimeUsageModelSection"
import PlaceholderSection     from "@/components/reports/sections/PlaceholderSection"

import type { SectionContext, SectionProps } from "@/components/reports/sections/types"
import type { ReportEntity, ReportSectionId } from "@/components/reports/types"

// Concrete section components keyed by id. Each umbrella id maps directly to
// a single component — one page per id, no expansion.
const COMPONENTS: Record<string, React.ComponentType<SectionProps>> = {
  "cover":           CoverSection,
  "quality":         QualitySection,
  "production":      ProductionSection,
  "events":          EventsHistorySection,
  "time-allocation": TimeUsageModelSection,

  // Legacy ids — pass through to the equivalent new section so old reports
  // still render with the same look.
  "quality-results":     QualitySection,
  "monthly-quality":     QualitySection,
  "production-metrics":  ProductionSection,
  "reagent-consumption": ProductionSection,
  "monthly-production":  ProductionSection,
  "events-history":      EventsHistorySection,
  "time-usage-model":    TimeUsageModelSection,
}

// Map of legacy id → umbrella id, used to dedupe so e.g. a legacy report with
// both "quality-results" and "monthly-quality" only renders one Quality page.
const TO_UMBRELLA: Record<string, string> = {
  "quality-results":     "quality",
  "monthly-quality":     "quality",
  "production-metrics":  "production",
  "reagent-consumption": "production",
  "monthly-production":  "production",
  "events-history":      "events",
  "time-usage-model":    "time-allocation",
}

export default function PrintPage() {
  const params = useParams<{ id: string }>()
  const id     = params?.id

  const [report, setReport] = useState<ReportEntity | null>(null)
  const [error,  setError]  = useState<string | null>(null)
  const [readyIds, setReadyIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!id) return
    fetch(`/api/reports/${id}`, { cache: "no-store" })
      .then(async r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))
      .then((data: ReportEntity) => setReport(data))
      .catch(err => setError(err instanceof Error ? err.message : "Couldn't load report."))
  }, [id])

  const ctx = useMemo<SectionContext | null>(() => report ? {
    report,
    rangeStart: new Date(report.rangeStart),
    rangeEnd:   new Date(report.rangeEnd),
  } : null, [report])

  // Build the actual list of pages to render. Normalize each enabled id to its
  // umbrella (so legacy reports collapse properly), dedupe, then prefix with
  // cover.
  const pages = useMemo<string[]>(() => {
    if (!report) return []
    const seen = new Set<string>()
    const out: string[] = []
    for (const s of report.sections) {
      if (!s.enabled) continue
      const normalized = TO_UMBRELLA[s.id] ?? s.id
      if (seen.has(normalized)) continue
      seen.add(normalized)
      out.push(normalized)
    }
    return out[0] === "cover" ? out : ["cover", ...out]
  }, [report])

  const allReady = !!report && pages.length > 0 && pages.every(p => readyIds.has(p))

  const markReady = useCallback((sectionId: string) => {
    setReadyIds(prev => prev.has(sectionId) ? prev : new Set(prev).add(sectionId))
  }, [])

  if (error) {
    return <FullScreen>Failed to load report: {error}</FullScreen>
  }
  if (!report || !ctx) {
    return <FullScreen>Loading…</FullScreen>
  }

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <style>{`
        html, body { background: #e7e9e5; margin: 0; padding: 0; }
        #print-root { margin: 0; padding: 0; display: flex; flex-direction: column; align-items: center; gap: 12px; padding-top: 12px; padding-bottom: 12px; }
        .report-page { margin: 0; }
        @page { size: 297mm 210mm; margin: 0; }
        @media print {
          html, body { background: #fff !important; margin: 0 !important; padding: 0 !important; }
          #print-root { gap: 0 !important; padding: 0 !important; }
          .report-page {
            box-shadow: none !important;
            margin: 0 !important;
            page-break-after: always;
            break-after: page;
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .report-page:last-of-type {
            page-break-after: auto !important;
            break-after: auto !important;
          }
        }
      `}</style>

      <div
        id="print-root"
        data-report-ready={allReady ? "true" : "false"}
      >
        {pages.length === 0 && (
          <FullScreen>No sections enabled for this report.</FullScreen>
        )}
        {pages.map(pageId => {
          const Section = COMPONENTS[pageId]
          if (!Section) {
            return <PlaceholderSection key={pageId} ctx={ctx} sectionId={pageId as ReportSectionId} onReady={() => markReady(pageId)}/>
          }
          return <Section key={pageId} ctx={ctx} onReady={() => markReady(pageId)}/>
        })}
      </div>
    </>
  )
}

function FullScreen({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#3f493f", fontSize: 14,
    }}>
      {children}
    </div>
  )
}
