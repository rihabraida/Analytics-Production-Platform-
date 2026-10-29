import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq, ilike } from 'drizzle-orm';
import type { DrizzleDB } from '../database/drizzle.provider';
import { areas, Area } from '../database/schema';
import { CreateAreaDto } from './dto/create-area.dto';
import type { AreaEntity } from './entities/area.entity';

@Injectable()
export class AreaService {
	constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

	private mapArea(area: Area): AreaEntity {
		return {
			id: String(area.id),
			name: area.name,
			createdAt: new Date(area.createdAt).toISOString(),
			updatedAt: new Date(area.updatedAt).toISOString(),
		};
	}

	async findAll(): Promise<AreaEntity[]> {
		const rows = await this.db.select().from(areas);
		return rows.map(this.mapArea);
	}

	async findOne(id: number): Promise<AreaEntity> {
		const [area] = await this.db
			.select()
			.from(areas)
			.where(eq(areas.id, id))
			.limit(1);

		if (!area) throw new NotFoundException(`Area #${id} not found`);
		return this.mapArea(area);
	}

	async findById(id: number): Promise<Area | undefined> {
		const [area] = await this.db
			.select()
			.from(areas)
			.where(eq(areas.id, id))
			.limit(1);
		return area;
	}

	async findByName(name: string): Promise<Area | undefined> {
		const [area] = await this.db
			.select()
			.from(areas)
			.where(ilike(areas.name, name.trim()))
			.limit(1);
		return area;
	}

	// Used by EventsService — finds existing area, does NOT create
	async findByNameOrFail(name: string): Promise<Area> {
		const area = await this.findByName(name);
		if (!area) throw new NotFoundException(`Area "${name}" not found. Please create it first.`);
		return area;
	}

	async create(dto: CreateAreaDto): Promise<AreaEntity> {
		const existing = await this.findByName(dto.name);
		if (existing) throw new BadRequestException(`Area "${dto.name}" already exists`);

		const [area] = await this.db
			.insert(areas)
			.values({ name: dto.name.trim().toLowerCase() })
			.returning();

		return this.mapArea(area);
	}

	async update(id: number, dto: Partial<CreateAreaDto>): Promise<AreaEntity> {
		await this.findOne(id); // throws if not found

		const [area] = await this.db
			.update(areas)
			.set({ name: dto.name?.trim().toLowerCase() })
			.where(eq(areas.id, id))
			.returning();

		return this.mapArea(area);
	}

	async remove(id: number): Promise<void> {
		await this.findOne(id); // throws if not found
		await this.db.delete(areas).where(eq(areas.id, id));
	}
}
