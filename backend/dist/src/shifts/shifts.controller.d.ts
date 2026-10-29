import { ShiftsService } from './shifts.service';
import { CreateShiftDto } from './dto/create-shift.dto';
import { UpdateShiftDto } from './dto/update-shift.dto';
export declare class ShiftsController {
    private readonly shiftsService;
    constructor(shiftsService: ShiftsService);
    findAll(): Promise<import("./entities/shift.entity").ShiftEntity[]>;
    findOne(id: string): Promise<import("./entities/shift.entity").ShiftDetailEntity>;
    create(dto: CreateShiftDto, req: any): Promise<import("./entities/shift.entity").ShiftEntity>;
    update(id: string, dto: UpdateShiftDto): Promise<import("./entities/shift.entity").ShiftEntity>;
    remove(id: string): Promise<void>;
}
