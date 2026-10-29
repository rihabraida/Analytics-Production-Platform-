import { IsArray, IsDateString, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import type { ReportFilters, ReportSectionRef } from './report-section.dto';

export class CreateReportDto {
  @IsString()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  site?: string;

  @IsDateString()
  rangeStart: string;

  @IsDateString()
  rangeEnd: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  dayShiftEngineer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  nightShiftEngineer?: string;

  // [{ id: 'cover', enabled: true }, …] — order matters
  @IsArray()
  sections: ReportSectionRef[];

  @IsOptional()
  @IsObject()
  filters?: ReportFilters;
}
