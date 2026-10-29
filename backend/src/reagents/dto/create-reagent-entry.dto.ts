import { IsNotEmpty, IsObject, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateReagentEntryDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;

  @IsObject()
  @IsNotEmpty()
  dosages: Record<string, { value: string; target: string }>;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
