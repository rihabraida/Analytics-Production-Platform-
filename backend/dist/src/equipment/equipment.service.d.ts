import type { DrizzleDB } from '../database/drizzle.provider';
import { Equipment } from '../database/schema';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import type { EquipmentEntity } from './entities/equipment.entity';
export declare class EquipmentService {
    private db;
    constructor(db: DrizzleDB);
    private mapEquipment;
    findAll(): Promise<EquipmentEntity[]>;
    findByArea(areaId: number): Promise<EquipmentEntity[]>;
    findOne(id: number): Promise<EquipmentEntity>;
    findById(id: number): Promise<Equipment | undefined>;
    findByNameAndArea(name: string, areaId: number): Promise<Equipment | undefined>;
    findByNameAndAreaOrFail(name: string, areaId: number): Promise<Equipment>;
    create(dto: CreateEquipmentDto): Promise<EquipmentEntity>;
    update(id: number, dto: Partial<CreateEquipmentDto>): Promise<EquipmentEntity>;
    remove(id: number): Promise<void>;
}
