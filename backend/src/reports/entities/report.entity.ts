import type { ReportFilters, ReportSectionRef } from '../dto/report-section.dto';

export type ReportStatus = 'DRAFT' | 'GENERATING' | 'READY' | 'FAILED';

export interface ReportEntity {
  id:                 string;
  title:              string;
  site:               string;
  rangeStart:         string;
  rangeEnd:           string;
  dayShiftEngineer:   string | null;
  nightShiftEngineer: string | null;
  sections:           ReportSectionRef[];
  filters:            ReportFilters;
  status:             ReportStatus;
  pdfUrl:             string | null;
  errorMsg:           string | null;
  createdByName:      string | null;
  createdAt:          string;
  updatedAt:          string;
}
