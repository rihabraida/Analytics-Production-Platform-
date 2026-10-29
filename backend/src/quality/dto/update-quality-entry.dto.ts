import { PartialType } from '@nestjs/mapped-types';
import { CreateQualityEntryDto } from './create-quality-entry.dto';

export class UpdateQualityEntryDto extends PartialType(CreateQualityEntryDto) {}
