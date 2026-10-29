import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, ilike } from 'drizzle-orm';
import type { DrizzleDB } from '../database/drizzle.provider';
import { equipment, Equipment } from '../database/schema';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import type { EquipmentEntity } from './entities/equipment.entity';

@Injectable()
export class EquipmentService {
	constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

	private mapEquipment(eq_: Equipment): EquipmentEntity {
		return {
			id: String(eq_.id),
			name: eq_.name,
			areaId: String(eq_.areaId),
			createdAt: new Date(eq_.createdAt).toISOString(),
			updatedAt: new Date(eq_.updatedAt).toISOString(),
		};
	}

	async findAll(): Promise<EquipmentEntity[]> {
		const rows = await this.db.select().from(equipment);
		return rows.map(this.mapEquipment);
	}

	async findByArea(areaId: number): Promise<EquipmentEntity[]> {
		const rows = await this.db
			.select()
			.from(equipment)
			.where(eq(equipment.areaId, areaId));
		return rows.map(this.mapEquipment);
	}

	async findOne(id: number): Promise<EquipmentEntity> {
		const [eq_] = await this.db
			.select()
			.from(equipment)
			.where(eq(equipment.id, id))
			.limit(1);

		if (!eq_) throw new NotFoundException(`Equipment #${id} not found`);
		return this.mapEquipment(eq_);
	}

	async findById(id: number): Promise<Equipment | undefined> {
		const [eq_] = await this.db
			.select()
			.from(equipment)
			.where(eq(equipment.id, id))
			.limit(1);
		return eq_;
	}

	// Used by EventsService — must already exist in asset management
	async findByNameAndArea(name: string, areaId: number): Promise<Equipment | undefined> {
		const [eq_] = await this.db
			.select()
			.from(equipment)
			.where(and(ilike(equipment.name, name.trim()), eq(equipment.areaId, areaId)))
			.limit(1);
		return eq_;
	}

	async findByNameAndAreaOrFail(name: string, areaId: number): Promise<Equipment> {
		const eq_ = await this.findByNameAndArea(name, areaId);
		if (!eq_) {
			throw new NotFoundException(`Equipment "${name}" not found in this area. Register it in asset management first.`);
		}
		return eq_;
	}

	// Asset management interface — full CRUD
	async create(dto: CreateEquipmentDto): Promise<EquipmentEntity> {
		const existing = await this.findByNameAndArea(dto.name, dto.areaId);
		if (existing) throw new BadRequestException(`Equipment "${dto.name}" already exists in this area`);

		const [eq_] = await this.db
			.insert(equipment)
			.values({ name: dto.name.trim().toLowerCase(), areaId: dto.areaId })
			.returning();

		return this.mapEquipment(eq_);
	}

	async update(id: number, dto: Partial<CreateEquipmentDto>): Promise<EquipmentEntity> {
		await this.findOne(id);

		const [eq_] = await this.db
			.update(equipment)
			.set({
				...(dto.name && { name: dto.name.trim().toLowerCase() }),
				...(dto.areaId && { areaId: dto.areaId }),
			})
			.where(eq(equipment.id, id))
			.returning();

		return this.mapEquipment(eq_);
	}

	async remove(id: number): Promise<void> {
		await this.findOne(id);
		await this.db.delete(equipment).where(eq(equipment.id, id));
	}
}
