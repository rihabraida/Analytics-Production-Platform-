import type { DrizzleDB } from '../database/drizzle.provider';
import { CreateReagentEntryDto } from './dto/create-reagent-entry.dto';
import { UpdateReagentEntryDto } from './dto/update-reagent-entry.dto';
import type { ReagentEntryEntity } from './entities/reagent-entry.entity';
export declare class ReagentsService {
    private db;
    constructor(db: DrizzleDB);
    private map;
    findByDate(date: string): Promise<ReagentEntryEntity | null>;
    findRecent(limit?: number): Promise<ReagentEntryEntity[]>;
    create(dto: CreateReagentEntryDto, currentUser?: {
        id: number;
        firstName: string;
        lastName: string;
    }): Promise<ReagentEntryEntity>;
    update(id: number, dto: UpdateReagentEntryDto): Promise<ReagentEntryEntity>;
    remove(id: number): Promise<void>;
    upsertByDate(dto: CreateReagentEntryDto, currentUser?: {
        id: number;
        firstName: string;
        lastName: string;
    }): Promise<ReagentEntryEntity>;
}
