import { PartialType } from '@nestjs/mapped-types';
import { CreateReagentEntryDto } from './create-reagent-entry.dto';

export class UpdateReagentEntryDto extends PartialType(CreateReagentEntryDto) {}
