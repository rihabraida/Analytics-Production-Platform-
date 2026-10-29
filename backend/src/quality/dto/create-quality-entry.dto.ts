import { IsNotEmpty, IsObject, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateQualityEntryDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;

  @IsObject()
  @IsNotEmpty()
  rawFeed: Record<string, string>;

  @IsObject()
  @IsNotEmpty()
  finalProduct: Record<string, string>;

  @IsObject()
  @IsNotEmpty()
  expectedFinal: Record<string, string>;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  gainBpl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
