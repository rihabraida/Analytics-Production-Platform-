import { ReagentsService } from './reagents.service';
import { CreateReagentEntryDto } from './dto/create-reagent-entry.dto';
import { UpdateReagentEntryDto } from './dto/update-reagent-entry.dto';
export declare class ReagentsController {
    private readonly reagentsService;
    constructor(reagentsService: ReagentsService);
    findAll(date?: string): Promise<import("./entities/reagent-entry.entity").ReagentEntryEntity | null> | Promise<import("./entities/reagent-entry.entity").ReagentEntryEntity[]>;
    create(dto: CreateReagentEntryDto, req: any): Promise<import("./entities/reagent-entry.entity").ReagentEntryEntity>;
    upsert(dto: CreateReagentEntryDto, req: any): Promise<import("./entities/reagent-entry.entity").ReagentEntryEntity>;
    update(id: string, dto: UpdateReagentEntryDto): Promise<import("./entities/reagent-entry.entity").ReagentEntryEntity>;
    remove(id: string): Promise<void>;
}
