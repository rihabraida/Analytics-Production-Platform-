import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq, ilike } from 'drizzle-orm';
import type { DrizzleDB } from '../database/drizzle.provider';
import { departments, Department } from '../database/schema';
import { CreateDepartmentDto } from './dto/create-department.dto';
import type { DepartmentEntity } from './entities/department.entity';

@Injectable()
export class DepartmentService {
	constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

	private mapDepartment(dept: Department): DepartmentEntity {
		return {
			id: String(dept.id),
			name: dept.name,
			createdAt: new Date(dept.createdAt).toISOString(),
			updatedAt: new Date(dept.updatedAt).toISOString(),
		};
	}

	async findAll(): Promise<DepartmentEntity[]> {
		const rows = await this.db.select().from(departments);
		return rows.map(this.mapDepartment);
	}

	async findOne(id: number): Promise<DepartmentEntity> {
		const [dept] = await this.db
			.select()
			.from(departments)
			.where(eq(departments.id, id))
			.limit(1);

		if (!dept) throw new NotFoundException(`Department #${id} not found`);
		return this.mapDepartment(dept);
	}

	async findById(id: number): Promise<Department | undefined> {
		const [dept] = await this.db
			.select()
			.from(departments)
			.where(eq(departments.id, id))
			.limit(1);
		return dept;
	}

	async findByName(name: string): Promise<Department | undefined> {
		const [dept] = await this.db
			.select()
			.from(departments)
			.where(ilike(departments.name, name.trim()))
			.limit(1);
		return dept;
	}

	// Used by EventsService — finds existing department, does NOT create
	async findByNameOrFail(name: string): Promise<Department> {
		const dept = await this.findByName(name);
		if (!dept) throw new NotFoundException(`Department "${name}" not found. Please create it first.`);
		return dept;
	}

	async create(dto: CreateDepartmentDto): Promise<DepartmentEntity> {
		const existing = await this.findByName(dto.name);
		if (existing) throw new BadRequestException(`Department "${dto.name}" already exists`);

		const [dept] = await this.db
			.insert(departments)
			.values({ name: dto.name.trim().toLowerCase() })
			.returning();

		return this.mapDepartment(dept);
	}

	async update(id: number, dto: Partial<CreateDepartmentDto>): Promise<DepartmentEntity> {
		await this.findOne(id);

		const [dept] = await this.db
			.update(departments)
			.set({ name: dto.name?.trim().toLowerCase() })
			.where(eq(departments.id, id))
			.returning();

		return this.mapDepartment(dept);
	}

	async remove(id: number): Promise<void> {
		await this.findOne(id);
		await this.db.delete(departments).where(eq(departments.id, id));
	}
}
