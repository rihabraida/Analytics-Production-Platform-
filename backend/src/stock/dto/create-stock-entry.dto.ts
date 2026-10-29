import { IsNotEmpty, IsObject, IsString, Matches } from 'class-validator';

export class CreateStockEntryDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;

  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'time must be HH:MM' })
  time: string;

  @IsObject()
  @IsNotEmpty()
  readings: Record<string, { type: string; totalizer: string }>;
}
