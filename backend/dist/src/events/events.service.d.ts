import type { DrizzleDB } from '../database/drizzle.provider';
import { AreaService } from '../area/area.service';
import { DepartmentService } from '../department/department.service';
import { EquipmentService } from '../equipment/equipment.service';
import { CreateEventDto, DowntimeReason, TimeUsage } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import type { EventEntity } from './entities/event.entity';
export declare class EventsService {
    private db;
    private readonly areaService;
    private readonly departmentService;
    private readonly equipmentService;
    constructor(db: DrizzleDB, areaService: AreaService, departmentService: DepartmentService, equipmentService: EquipmentService);
    private computeDuration;
    private computeStatus;
    private mapEvent;
    private resolveArea;
    private resolveDepartment;
    findAll(): Promise<EventEntity[]>;
    findOne(id: number): Promise<EventEntity>;
    create(dto: CreateEventDto, currentUser?: {
        id: number;
        firstName: string;
        lastName: string;
    }): Promise<EventEntity>;
    update(id: number, dto: UpdateEventDto): Promise<EventEntity>;
    remove(id: number): Promise<void>;
    getReasonOptions(): DowntimeReason[];
    getTimeUsageOptions(): TimeUsage[];
}
