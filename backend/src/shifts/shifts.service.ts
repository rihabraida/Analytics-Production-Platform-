import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, between, count, desc, eq, gte, lte } from 'drizzle-orm';
import type { DrizzleDB } from '../database/drizzle.provider';
import { shiftLogs, areas, events, users } from '../database/schema';
import { EventsService } from '../events/events.service';
import { CreateShiftDto } from './dto/create-shift.dto';
import { UpdateShiftDto } from './dto/update-shift.dto';
import type { ShiftDetailEntity, ShiftEntity } from './entities/shift.entity';

type ShiftJoinRow = {
  shift_logs: {
    id: number;
    shiftDate: string;
    period: 'DAY' | 'NIGHT';
    areaId: number;
    startAt: Date;
    endAt: Date;
    notes: string;
    instructions: string;
    createdBy: number;
    createdAt: Date;
    updatedAt: Date;
  };
  areas: { name: string } | null;
  users: { firstName: string; lastName: string } | null;
};

@Injectable()
export class ShiftsService {
  constructor(
    @Inject('DATABASE_CONNECTION') private db: DrizzleDB,
    private readonly eventsService: EventsService,
  ) {}

  private async countEvents(start: Date, end: Date, areaId: number): Promise<number> {
    const [row] = await this.db
      .select({ value: count() })
      .from(events)
      .where(
        and(
          eq(events.areaId, areaId),
          gte(events.from, start),
          lte(events.from, end),
        ),
      );
    return Number(row?.value ?? 0);
  }

  private map(row: ShiftJoinRow, eventCount: number): ShiftEntity {
    const s = row.shift_logs;
    return {
      id: String(s.id),
      date: typeof s.shiftDate === 'string' ? s.shiftDate : new Date(s.shiftDate).toISOString().slice(0, 10),
      period: s.period,
      areaId: String(s.areaId),
      areaName: row.areas?.name ?? `Area ${s.areaId}`,
      startAt: new Date(s.startAt).toISOString(),
      endAt: new Date(s.endAt).toISOString(),
      notes: s.notes ?? '',
      instructions: s.instructions ?? '',
      createdBy: String(s.createdBy),
      createdByName: row.users ? `${row.users.firstName} ${row.users.lastName}` : null,
      createdAt: new Date(s.createdAt).toISOString(),
      updatedAt: new Date(s.updatedAt).toISOString(),
      eventCount,
    };
  }

  async findAll(): Promise<ShiftEntity[]> {
    const rows = await this.db
      .select()
      .from(shiftLogs)
      .leftJoin(areas, eq(shiftLogs.areaId, areas.id))
      .leftJoin(users, eq(shiftLogs.createdBy, users.id))
      .orderBy(desc(shiftLogs.startAt));

    const out: ShiftEntity[] = [];
    for (const r of rows) {
      const row = r as ShiftJoinRow;
      const eventCount = await this.countEvents(row.shift_logs.startAt, row.shift_logs.endAt, row.shift_logs.areaId);
      out.push(this.map(row, eventCount));
    }
    return out;
  }

  async findOne(id: number): Promise<ShiftDetailEntity> {
    const [row] = await this.db
      .select()
      .from(shiftLogs)
      .leftJoin(areas, eq(shiftLogs.areaId, areas.id))
      .leftJoin(users, eq(shiftLogs.createdBy, users.id))
      .where(eq(shiftLogs.id, id))
      .limit(1);
    if (!row) throw new NotFoundException(`Shift #${id} not found`);

    const j = row as ShiftJoinRow;
    const start = j.shift_logs.startAt;
    const end = j.shift_logs.endAt;
    const areaId = j.shift_logs.areaId;

    const all = await this.eventsService.findAll();
    const inWindow = all.filter((e) => {
      const t = new Date(e.from).getTime();
      return e.areaId === String(areaId) && t >= start.getTime() && t <= end.getTime();
    });

    return {
      ...this.map(j, inWindow.length),
      events: inWindow,
    };
  }

  async create(dto: CreateShiftDto, currentUser: { id: number; firstName: string; lastName: string }): Promise<ShiftEntity> {
    const [row] = await this.db
      .insert(shiftLogs)
      .values({
        shiftDate: dto.date,
        period: dto.period,
        areaId: dto.areaId,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
        notes: dto.notes ?? '',
        instructions: dto.instructions ?? '',
        createdBy: currentUser.id,
      })
      .returning();

    const [joined] = await this.db
      .select()
      .from(shiftLogs)
      .leftJoin(areas, eq(shiftLogs.areaId, areas.id))
      .leftJoin(users, eq(shiftLogs.createdBy, users.id))
      .where(eq(shiftLogs.id, row.id))
      .limit(1);

    const j = joined as ShiftJoinRow;
    const eventCount = await this.countEvents(j.shift_logs.startAt, j.shift_logs.endAt, j.shift_logs.areaId);
    return this.map(j, eventCount);
  }

  async update(id: number, dto: UpdateShiftDto): Promise<ShiftEntity> {
    const [existing] = await this.db.select().from(shiftLogs).where(eq(shiftLogs.id, id)).limit(1);
    if (!existing) throw new NotFoundException(`Shift #${id} not found`);

    await this.db
      .update(shiftLogs)
      .set({
        ...(dto.date !== undefined && { shiftDate: dto.date }),
        ...(dto.period !== undefined && { period: dto.period }),
        ...(dto.areaId !== undefined && { areaId: dto.areaId }),
        ...(dto.startAt !== undefined && { startAt: new Date(dto.startAt) }),
        ...(dto.endAt !== undefined && { endAt: new Date(dto.endAt) }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.instructions !== undefined && { instructions: dto.instructions }),
        updatedAt: new Date(),
      })
      .where(eq(shiftLogs.id, id));

    const [joined] = await this.db
      .select()
      .from(shiftLogs)
      .leftJoin(areas, eq(shiftLogs.areaId, areas.id))
      .leftJoin(users, eq(shiftLogs.createdBy, users.id))
      .where(eq(shiftLogs.id, id))
      .limit(1);

    const j = joined as ShiftJoinRow;
    const eventCount = await this.countEvents(j.shift_logs.startAt, j.shift_logs.endAt, j.shift_logs.areaId);
    return this.map(j, eventCount);
  }

  async remove(id: number): Promise<void> {
    const [row] = await this.db.select().from(shiftLogs).where(eq(shiftLogs.id, id)).limit(1);
    if (!row) throw new NotFoundException(`Shift #${id} not found`);
    await this.db.delete(shiftLogs).where(eq(shiftLogs.id, id));
  }
}
