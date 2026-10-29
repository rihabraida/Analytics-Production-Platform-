import type { DrizzleDB } from '../database/drizzle.provider';
import { Department } from '../database/schema';
import { CreateDepartmentDto } from './dto/create-department.dto';
import type { DepartmentEntity } from './entities/department.entity';
export declare class DepartmentService {
    private db;
    constructor(db: DrizzleDB);
    private mapDepartment;
    findAll(): Promise<DepartmentEntity[]>;
    findOne(id: number): Promise<DepartmentEntity>;
    findById(id: number): Promise<Department | undefined>;
    findByName(name: string): Promise<Department | undefined>;
    findByNameOrFail(name: string): Promise<Department>;
    create(dto: CreateDepartmentDto): Promise<DepartmentEntity>;
    update(id: number, dto: Partial<CreateDepartmentDto>): Promise<DepartmentEntity>;
    remove(id: number): Promise<void>;
}
