import { EquipmentService } from './equipment.service';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
export declare class EquipmentController {
    private readonly equipmentService;
    constructor(equipmentService: EquipmentService);
    create(dto: CreateEquipmentDto): Promise<import("./entities/equipment.entity").EquipmentEntity>;
    findAll(areaId?: string): Promise<import("./entities/equipment.entity").EquipmentEntity[]>;
    findOne(id: string): Promise<import("./entities/equipment.entity").EquipmentEntity>;
    update(id: string, dto: Partial<CreateEquipmentDto>): Promise<import("./entities/equipment.entity").EquipmentEntity>;
    remove(id: string): Promise<void>;
}
