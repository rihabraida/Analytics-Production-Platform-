import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import type { DrizzleDB } from '../database/drizzle.provider';
import { areas, departments, equipment, events, users } from '../database/schema';
import { AreaService } from '../area/area.service';
import { DepartmentService } from '../department/department.service';
import { EquipmentService } from '../equipment/equipment.service';
import { CreateEventDto, DowntimeReason, TimeUsage } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import type { EventEntity } from './entities/event.entity';

type EventJoinRow = {
  events: {
    id: number;
    areaId: number;
    departmentId: number | null;
    equipmentId: number | null;
    createdBy: number | null;
    isFullStop: boolean;
    reason: DowntimeReason | null;
    timeUsage: TimeUsage | null;
    from: Date;
    to: Date | null;
    description: string;
    createdAt: Date;
    updatedAt: Date;
  };
  areas: { name: string } | null;
  departments: { name: string } | null;
  equipment: { name: string } | null;
  users: { firstName: string; lastName: string } | null;
};

@Injectable()
export class EventsService {
  constructor(
    @Inject('DATABASE_CONNECTION') private db: DrizzleDB,
    private readonly areaService: AreaService,
    private readonly departmentService: DepartmentService,
    private readonly equipmentService: EquipmentService,
  ) {}

  private computeDuration(from: Date, to: Date | null): number | null {
    if (!to) return null;
    return Math.round((to.getTime() - from.getTime()) / 60000);
  }

  private computeStatus(isFullStop: boolean, to: Date | null): 'running' | 'stopped' | 'maintenance' {
    if (to) return 'running';
    return isFullStop ? 'stopped' : 'maintenance';
  }

  private mapEvent(row: EventJoinRow): EventEntity {
    const event = row.events;

    return {
      id: String(event.id),
      areaId: String(event.areaId),
      areaName: row.areas?.name ?? `Area ${event.areaId}`,
      departmentId: event.departmentId !== null ? String(event.departmentId) : null,
      equipmentId: event.equipmentId !== null ? String(event.equipmentId) : null,
      departmentName: row.departments?.name ?? null,
      equipmentName: row.equipment?.name ?? null,
      createdByName: row.users ? `${row.users.firstName} ${row.users.lastName}` : null,
      isFullStop: event.isFullStop,
      reason: event.reason,
      timeUsage: event.timeUsage,
      status: this.computeStatus(event.isFullStop, event.to),
      from: new Date(event.from).toISOString(),
      to: event.to ? new Date(event.to).toISOString() : null,
      durationMinutes: this.computeDuration(event.from, event.to),
      description: event.description ?? '',
      createdAt: new Date(event.createdAt).toISOString(),
      updatedAt: new Date(event.updatedAt).toISOString(),
    };
  }

  private async resolveArea(dto: { areaId?: number; area?: string }) {
    if (dto.areaId !== undefined) {
      const area = await this.areaService.findById(dto.areaId);
      if (!area) throw new NotFoundException(`Area #${dto.areaId} not found`);
      return area;
    }

    if (dto.area) {
      return this.areaService.findByNameOrFail(dto.area);
    }

    throw new BadRequestException('Either areaId or area must be provided');
  }

  private async resolveDepartment(dto: { departmentId?: number; department?: string }) {
    if (dto.departmentId !== undefined) {
      const department = await this.departmentService.findById(dto.departmentId);
      if (!department) throw new NotFoundException(`Department #${dto.departmentId} not found`);
      return department;
    }

    if (dto.department) {
      return this.departmentService.findByNameOrFail(dto.department);
    }

    return null;
  }

  async findAll(): Promise<EventEntity[]> {
    const rows = await this.db
      .select()
      .from(events)
      .leftJoin(areas, eq(events.areaId, areas.id))
      .leftJoin(departments, eq(events.departmentId, departments.id))
      .leftJoin(equipment, eq(events.equipmentId, equipment.id))
      .leftJoin(users, eq(events.createdBy, users.id))
      .orderBy(desc(events.from));

    return rows.map((row) => this.mapEvent(row as EventJoinRow));
  }

  async findOne(id: number): Promise<EventEntity> {
    const rows = await this.db
      .select()
      .from(events)
      .leftJoin(areas, eq(events.areaId, areas.id))
      .leftJoin(departments, eq(events.departmentId, departments.id))
      .leftJoin(equipment, eq(events.equipmentId, equipment.id))
      .leftJoin(users, eq(events.createdBy, users.id))
      .where(eq(events.id, id))
      .limit(1);

    if (!rows.length) throw new NotFoundException(`Event #${id} not found`);
    return this.mapEvent(rows[0] as EventJoinRow);
  }

  async create(
    dto: CreateEventDto,
    currentUser?: { id: number; firstName: string; lastName: string },
  ): Promise<EventEntity> {
    const area = await this.resolveArea(dto);
    const department = await this.resolveDepartment(dto);

    const equip = dto.equipmentId !== undefined
      ? await this.equipmentService.findById(dto.equipmentId)
      : null;

    if (dto.equipmentId !== undefined && !equip) {
      throw new NotFoundException(`Equipment #${dto.equipmentId} not found. Register it in asset management first.`);
    }

    const [event] = await this.db
      .insert(events)
      .values({
        areaId: area.id,
        departmentId: department?.id ?? null,
        equipmentId: equip?.id ?? null,
        createdBy: currentUser?.id ?? null,
        isFullStop: dto.isFullStop,
        reason: dto.reason,
        timeUsage: dto.timeUsage,
        from: new Date(dto.from),
        to: dto.to ? new Date(dto.to) : null,
        description: dto.description ?? '',
      })
      .returning();

    return this.mapEvent({
      events: event as EventJoinRow['events'],
      areas: { name: area.name },
      departments: department ? { name: department.name } : null,
      equipment: equip ? { name: equip.name } : null,
      users: currentUser ? { firstName: currentUser.firstName, lastName: currentUser.lastName } : null,
    });
  }

  async update(id: number, dto: UpdateEventDto): Promise<EventEntity> {
    await this.findOne(id);

    const area = dto.areaId !== undefined || dto.area !== undefined
      ? await this.resolveArea(dto)
      : undefined;

    const department = dto.departmentId !== undefined || dto.department !== undefined
      ? await this.resolveDepartment(dto)
      : undefined;

    const equip = dto.equipmentId !== undefined
      ? await this.equipmentService.findById(dto.equipmentId)
      : undefined;

    if (dto.equipmentId !== undefined && !equip) {
      throw new NotFoundException(`Equipment #${dto.equipmentId} not found. Register it in asset management first.`);
    }

    const [event] = await this.db
      .update(events)
      .set({
        ...(area && { areaId: area.id }),
        ...(department !== undefined && { departmentId: department?.id ?? null }),
        ...(equip !== undefined && { equipmentId: equip?.id ?? null }),
        ...(dto.isFullStop !== undefined && { isFullStop: dto.isFullStop }),
        ...(dto.reason && { reason: dto.reason }),
        ...(dto.timeUsage && { timeUsage: dto.timeUsage }),
        ...(dto.from && { from: new Date(dto.from) }),
        ...(dto.to !== undefined && { to: dto.to ? new Date(dto.to) : null }),
        ...(dto.description !== undefined && { description: dto.description }),
      })
      .where(eq(events.id, id))
      .returning();

    const [joined] = await this.db
      .select()
      .from(events)
      .leftJoin(areas, eq(events.areaId, areas.id))
      .leftJoin(departments, eq(events.departmentId, departments.id))
      .leftJoin(equipment, eq(events.equipmentId, equipment.id))
      .leftJoin(users, eq(events.createdBy, users.id))
      .where(eq(events.id, event.id))
      .limit(1);

    if (!joined) throw new NotFoundException(`Event #${id} not found after update`);
    return this.mapEvent(joined as EventJoinRow);
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);
    await this.db.delete(events).where(eq(events.id, id));
  }

  getReasonOptions() {
    return Object.values(DowntimeReason);
  }

  getTimeUsageOptions() {
    return Object.values(TimeUsage);
  }
}
