import { IsObject, IsOptional, IsString, Matches } from 'class-validator';

export class UpdateStockEntryDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'time must be HH:MM' })
  time?: string;

  @IsOptional()
  @IsObject()
  readings?: Record<string, { type: string; totalizer: string }>;
}
