// Canonical list of section IDs the frontend can include in a report.
// Order in this array == default render order; the frontend may override
// the order by reordering the `sections` jsonb on the row.
// The four umbrella ids (quality, production, events, time-allocation) are
// what the picker offers; legacy ids are kept so older reports still render.
export const REPORT_SECTION_IDS = [
  'cover',
  'quality',
  'production',
  'events',
  'time-allocation',
  // Legacy / underlying section ids
  'quality-results',
  'production-metrics',
  'reagent-consumption',
  'monthly-production',
  'monthly-quality',
  'events-history',
  'time-usage-model',
] as const;

export type ReportSectionId = (typeof REPORT_SECTION_IDS)[number];

export interface ReportSectionRef {
  id:      ReportSectionId;
  enabled: boolean;
}

export interface ReportFilters {
  areaId?: number | null;
}
