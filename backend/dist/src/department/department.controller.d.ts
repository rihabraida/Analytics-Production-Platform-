import { DepartmentService } from './department.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
export declare class DepartmentController {
    private readonly departmentService;
    constructor(departmentService: DepartmentService);
    create(dto: CreateDepartmentDto): Promise<import("./entities/department.entity").DepartmentEntity>;
    findAll(): Promise<import("./entities/department.entity").DepartmentEntity[]>;
    findOne(id: string): Promise<import("./entities/department.entity").DepartmentEntity>;
    update(id: string, dto: Partial<CreateDepartmentDto>): Promise<import("./entities/department.entity").DepartmentEntity>;
    remove(id: string): Promise<void>;
}
