import { IsString, IsBoolean, IsOptional, IsEnum, IsDateString, IsNumber } from 'class-validator';
import { DowntimeReason, TimeUsage } from './create-event.dto';

export class UpdateEventDto {
  @IsOptional()
  @IsNumber()
  areaId?: number;

  @IsOptional()
  @IsNumber()
  departmentId?: number;

  @IsOptional()
  @IsString()
  area?: string;

  @IsOptional()
  @IsString()
  department?: string;

  @IsOptional()
  @IsNumber()
  equipmentId?: number;

  @IsOptional()
  @IsBoolean()
  isFullStop?: boolean;

  @IsOptional()
  @IsEnum(DowntimeReason)
  reason?: DowntimeReason;

  @IsOptional()
  @IsEnum(TimeUsage)
  timeUsage?: TimeUsage;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
