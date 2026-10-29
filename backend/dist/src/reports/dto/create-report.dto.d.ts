import type { ReportFilters, ReportSectionRef } from './report-section.dto';
export declare class CreateReportDto {
    title: string;
    site?: string;
    rangeStart: string;
    rangeEnd: string;
    dayShiftEngineer?: string;
    nightShiftEngineer?: string;
    sections: ReportSectionRef[];
    filters?: ReportFilters;
}
