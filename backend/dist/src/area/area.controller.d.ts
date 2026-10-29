import { AreaService } from './area.service';
import { CreateAreaDto } from './dto/create-area.dto';
export declare class AreaController {
    private readonly areaService;
    constructor(areaService: AreaService);
    create(createAreaDto: CreateAreaDto): Promise<import("./entities/area.entity").AreaEntity>;
    findAll(): Promise<import("./entities/area.entity").AreaEntity[]>;
    findOne(id: string): Promise<import("./entities/area.entity").AreaEntity>;
    update(id: string, dto: Partial<CreateAreaDto>): Promise<import("./entities/area.entity").AreaEntity>;
    remove(id: string): Promise<void>;
}
