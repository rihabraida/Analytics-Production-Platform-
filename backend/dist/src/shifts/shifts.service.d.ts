import type { DrizzleDB } from '../database/drizzle.provider';
import { EventsService } from '../events/events.service';
import { CreateShiftDto } from './dto/create-shift.dto';
import { UpdateShiftDto } from './dto/update-shift.dto';
import type { ShiftDetailEntity, ShiftEntity } from './entities/shift.entity';
export declare class ShiftsService {
    private db;
    private readonly eventsService;
    constructor(db: DrizzleDB, eventsService: EventsService);
    private countEvents;
    private map;
    findAll(): Promise<ShiftEntity[]>;
    findOne(id: number): Promise<ShiftDetailEntity>;
    create(dto: CreateShiftDto, currentUser: {
        id: number;
        firstName: string;
        lastName: string;
    }): Promise<ShiftEntity>;
    update(id: number, dto: UpdateShiftDto): Promise<ShiftEntity>;
    remove(id: number): Promise<void>;
}
