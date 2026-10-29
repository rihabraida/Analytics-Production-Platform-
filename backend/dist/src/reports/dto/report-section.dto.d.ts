export declare const REPORT_SECTION_IDS: readonly ["cover", "quality", "production", "events", "time-allocation", "quality-results", "production-metrics", "reagent-consumption", "monthly-production", "monthly-quality", "events-history", "time-usage-model"];
export type ReportSectionId = (typeof REPORT_SECTION_IDS)[number];
export interface ReportSectionRef {
    id: ReportSectionId;
    enabled: boolean;
}
export interface ReportFilters {
    areaId?: number | null;
}
