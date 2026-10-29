import type { DrizzleDB } from '../database/drizzle.provider';
import { CreateStockEntryDto } from './dto/create-stock-entry.dto';
import { UpdateStockEntryDto } from './dto/update-stock-entry.dto';
import type { StockEntryEntity } from './entities/stock-entry.entity';
export declare class StockService {
    private db;
    constructor(db: DrizzleDB);
    private map;
    findByDate(date: string): Promise<StockEntryEntity[]>;
    findRecent(limit?: number): Promise<StockEntryEntity[]>;
    create(dto: CreateStockEntryDto, currentUser?: {
        id: number;
        firstName: string;
        lastName: string;
    }): Promise<StockEntryEntity>;
    update(id: number, dto: UpdateStockEntryDto): Promise<StockEntryEntity>;
    remove(id: number): Promise<void>;
    clearDate(date: string, userId?: number): Promise<number>;
}
