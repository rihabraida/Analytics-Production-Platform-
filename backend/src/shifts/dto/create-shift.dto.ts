import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export enum ShiftPeriod {
  DAY = 'DAY',
  NIGHT = 'NIGHT',
}

export class CreateShiftDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;

  @IsEnum(ShiftPeriod)
  period: ShiftPeriod;

  @IsInt()
  areaId: number;

  @IsDateString()
  startAt: string;

  @IsDateString()
  endAt: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  instructions?: string;
}
