// Four user-facing report sections. The print page expands each id into one
// or more underlying section components (see EXPANDED_SECTIONS in
// src/app/(print)/reports/[id]/print/page.tsx). "cover" is always rendered
// before the body — it's not user-selectable.
export const REPORT_SECTION_IDS = [
  "cover",
  "quality",
  "production",
  "events",
  "time-allocation",
  // Legacy ids kept so old reports still render. Not exposed in the picker.
  "quality-results",
  "production-metrics",
  "reagent-consumption",
  "monthly-production",
  "monthly-quality",
  "events-history",
  "time-usage-model",
] as const

export type ReportSectionId = (typeof REPORT_SECTION_IDS)[number]

export interface ReportSectionRef {
  id:      ReportSectionId
  enabled: boolean
}

export interface ReportFilters {
  areaId?: number | null
}

export type ReportStatus = "DRAFT" | "GENERATING" | "READY" | "FAILED"

export interface ReportEntity {
  id:                 string
  title:              string
  site:               string
  rangeStart:         string
  rangeEnd:           string
  dayShiftEngineer:   string | null
  nightShiftEngineer: string | null
  sections:           ReportSectionRef[]
  filters:            ReportFilters
  status:             ReportStatus
  pdfUrl:             string | null
  errorMsg:           string | null
  createdByName:      string | null
  createdAt:          string
  updatedAt:          string
}

export interface SectionMeta {
  id:          ReportSectionId
  title:       string
  description: string
  icon:        string
  status:      "ready" | "stub"
}

// Only the four umbrella sections are user-pickable. "cover" is always on.
export const SECTION_CATALOG: SectionMeta[] = [
  {
    id: "quality",
    title: "Quality",
    description: "Quality result for the period (BPL, CO₂, SiO₂, MgO, Cd, H₂O) plus BPL raw-vs-final trend.",
    icon: "science",
    status: "ready",
  },
  {
    id: "production",
    title: "Production",
    description: "Production output, reagent consumption and a simple production-vs-target analysis chart.",
    icon: "factory",
    status: "ready",
  },
  {
    id: "events",
    title: "Events",
    description: "Downtime event history over the selected range — area, equipment, reason, duration.",
    icon: "history",
    status: "ready",
  },
  {
    id: "time-allocation",
    title: "Time Allocation",
    description: "Time-usage allocation chart plus per-area and per-reason downtime breakdowns.",
    icon: "schema",
    status: "ready",
  },
]

export const DEFAULT_SECTIONS: ReportSectionRef[] = SECTION_CATALOG.map(s => ({
  id: s.id,
  enabled: true,
}))
