import type { DrizzleDB } from '../database/drizzle.provider';
import { Area } from '../database/schema';
import { CreateAreaDto } from './dto/create-area.dto';
import type { AreaEntity } from './entities/area.entity';
export declare class AreaService {
    private db;
    constructor(db: DrizzleDB);
    private mapArea;
    findAll(): Promise<AreaEntity[]>;
    findOne(id: number): Promise<AreaEntity>;
    findById(id: number): Promise<Area | undefined>;
    findByName(name: string): Promise<Area | undefined>;
    findByNameOrFail(name: string): Promise<Area>;
    create(dto: CreateAreaDto): Promise<AreaEntity>;
    update(id: number, dto: Partial<CreateAreaDto>): Promise<AreaEntity>;
    remove(id: number): Promise<void>;
}
