import { QualityService } from './quality.service';
import { CreateQualityEntryDto } from './dto/create-quality-entry.dto';
import { UpdateQualityEntryDto } from './dto/update-quality-entry.dto';
export declare class QualityController {
    private readonly qualityService;
    constructor(qualityService: QualityService);
    findAll(date?: string): Promise<import("./entities/quality-entry.entity").QualityEntryEntity | null> | Promise<import("./entities/quality-entry.entity").QualityEntryEntity[]>;
    create(dto: CreateQualityEntryDto, req: any): Promise<import("./entities/quality-entry.entity").QualityEntryEntity>;
    upsert(dto: CreateQualityEntryDto, req: any): Promise<import("./entities/quality-entry.entity").QualityEntryEntity>;
    update(id: string, dto: UpdateQualityEntryDto): Promise<import("./entities/quality-entry.entity").QualityEntryEntity>;
    remove(id: string): Promise<void>;
}
