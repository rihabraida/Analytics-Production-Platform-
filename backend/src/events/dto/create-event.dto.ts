import { IsString, IsBoolean, IsOptional, IsEnum, IsDateString, IsNumber } from 'class-validator';

export enum DowntimeReason {
  BREAKDOWN = 'BREAKDOWN',
  PLANNED_MAINTENANCE = 'PLANNED_MAINTENANCE',
  NO_DEMAND = 'NO_DEMAND',
  CHANGEOVER = 'CHANGEOVER',
  QUALITY_ISSUE = 'QUALITY_ISSUE',
  WAITING_MATERIAL = 'WAITING_MATERIAL',
  WAITING_OPERATOR = 'WAITING_OPERATOR',
  OTHER = 'OTHER',
}

export enum TimeUsage {
  PRODUCTIVE = 'PRODUCTIVE',
  PLANNED_DOWNTIME = 'PLANNED_DOWNTIME',
  UNPLANNED_DOWNTIME = 'UNPLANNED_DOWNTIME',
  IDLE = 'IDLE',
  NO_DEMAND = 'NO_DEMAND',
}

export class CreateEventDto {
  // preferred payload: foreign key ids
  @IsOptional()
  @IsNumber()
  areaId?: number;

  @IsOptional()
  @IsNumber()
  departmentId?: number;

  @IsOptional()
  @IsNumber()
  equipmentId?: number;

  // backward-compatible name payload (optional)
  @IsOptional()
  @IsString()
  area?: string;

  @IsOptional()
  @IsString()
  department?: string;

  @IsBoolean()
  isFullStop: boolean;

  // static enums — no DB lookup needed
  @IsEnum(DowntimeReason)
  reason: DowntimeReason;

  @IsEnum(TimeUsage)
  timeUsage: TimeUsage;

  @IsDateString()
  from: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsString()
  description?: string;
}