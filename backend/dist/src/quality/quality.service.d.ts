import type { DrizzleDB } from '../database/drizzle.provider';
import { CreateQualityEntryDto } from './dto/create-quality-entry.dto';
import { UpdateQualityEntryDto } from './dto/update-quality-entry.dto';
import type { QualityEntryEntity, QualityRowDto } from './entities/quality-entry.entity';
declare const EMPTY_ROW: QualityRowDto;
export declare class QualityService {
    private db;
    constructor(db: DrizzleDB);
    private map;
    findByDate(date: string): Promise<QualityEntryEntity | null>;
    findRecent(limit?: number): Promise<QualityEntryEntity[]>;
    create(dto: CreateQualityEntryDto, currentUser?: {
        id: number;
        firstName: string;
        lastName: string;
    }): Promise<QualityEntryEntity>;
    update(id: number, dto: UpdateQualityEntryDto): Promise<QualityEntryEntity>;
    remove(id: number): Promise<void>;
    upsertByDate(dto: CreateQualityEntryDto, currentUser?: {
        id: number;
        firstName: string;
        lastName: string;
    }): Promise<QualityEntryEntity>;
}
export { EMPTY_ROW };
