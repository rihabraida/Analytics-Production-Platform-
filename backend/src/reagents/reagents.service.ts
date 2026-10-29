import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import type { DrizzleDB } from '../database/drizzle.provider';
import { reagentEntries, users } from '../database/schema';
import { CreateReagentEntryDto } from './dto/create-reagent-entry.dto';
import { UpdateReagentEntryDto } from './dto/update-reagent-entry.dto';
import type { ReagentDosageDto, ReagentEntryEntity } from './entities/reagent-entry.entity';

type ReagentJoinRow = {
  reagent_entries: {
    id: number;
    readingDate: string;
    dosages: any;
    notes: string;
    createdBy: number | null;
    createdAt: Date;
    updatedAt: Date;
  };
  users: { firstName: string; lastName: string } | null;
};

function normalizeDosages(input: any): Record<string, ReagentDosageDto> {
  const src = input && typeof input === 'object' ? input : {};
  const out: Record<string, ReagentDosageDto> = {};
  for (const key of Object.keys(src)) {
    const d = src[key] ?? {};
    out[key] = {
      value: String(d.value ?? ''),
      target: String(d.target ?? ''),
    };
  }
  return out;
}

@Injectable()
export class ReagentsService {
  constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

  private map(row: ReagentJoinRow): ReagentEntryEntity {
    const e = row.reagent_entries;
    return {
      id: String(e.id),
      date: typeof e.readingDate === 'string' ? e.readingDate : new Date(e.readingDate).toISOString().slice(0, 10),
      dosages: normalizeDosages(e.dosages),
      notes: e.notes ?? '',
      createdBy: e.createdBy !== null ? String(e.createdBy) : null,
      createdByName: row.users ? `${row.users.firstName} ${row.users.lastName}` : null,
      createdAt: new Date(e.createdAt).toISOString(),
      updatedAt: new Date(e.updatedAt).toISOString(),
    };
  }

  async findByDate(date: string): Promise<ReagentEntryEntity | null> {
    const rows = await this.db
      .select()
      .from(reagentEntries)
      .leftJoin(users, eq(reagentEntries.createdBy, users.id))
      .where(eq(reagentEntries.readingDate, date))
      .limit(1);
    if (rows.length === 0) return null;
    return this.map(rows[0] as ReagentJoinRow);
  }

  async findRecent(limit = 60): Promise<ReagentEntryEntity[]> {
    const rows = await this.db
      .select()
      .from(reagentEntries)
      .leftJoin(users, eq(reagentEntries.createdBy, users.id))
      .orderBy(desc(reagentEntries.readingDate))
      .limit(limit);
    return rows.map((r) => this.map(r as ReagentJoinRow));
  }

  async create(
    dto: CreateReagentEntryDto,
    currentUser?: { id: number; firstName: string; lastName: string },
  ): Promise<ReagentEntryEntity> {
    const existing = await this.findByDate(dto.date);
    if (existing) {
      throw new ConflictException(`Reagent entry for ${dto.date} already exists — use PATCH /api/reagent-entries/${existing.id}`);
    }

    const [row] = await this.db
      .insert(reagentEntries)
      .values({
        readingDate: dto.date,
        dosages: normalizeDosages(dto.dosages),
        notes: dto.notes ?? '',
        createdBy: currentUser?.id ?? null,
      })
      .returning();

    return this.map({
      reagent_entries: row as ReagentJoinRow['reagent_entries'],
      users: currentUser ? { firstName: currentUser.firstName, lastName: currentUser.lastName } : null,
    });
  }

  async update(id: number, dto: UpdateReagentEntryDto): Promise<ReagentEntryEntity> {
    const [existing] = await this.db
      .select()
      .from(reagentEntries)
      .where(eq(reagentEntries.id, id))
      .limit(1);
    if (!existing) throw new NotFoundException(`Reagent entry #${id} not found`);

    await this.db
      .update(reagentEntries)
      .set({
        ...(dto.dosages !== undefined && { dosages: normalizeDosages(dto.dosages) }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        updatedAt: new Date(),
      })
      .where(eq(reagentEntries.id, id));

    const [joined] = await this.db
      .select()
      .from(reagentEntries)
      .leftJoin(users, eq(reagentEntries.createdBy, users.id))
      .where(eq(reagentEntries.id, id))
      .limit(1);

    return this.map(joined as ReagentJoinRow);
  }

  async remove(id: number): Promise<void> {
    const [row] = await this.db
      .select()
      .from(reagentEntries)
      .where(eq(reagentEntries.id, id))
      .limit(1);
    if (!row) throw new NotFoundException(`Reagent entry #${id} not found`);
    await this.db.delete(reagentEntries).where(eq(reagentEntries.id, id));
  }

  async upsertByDate(
    dto: CreateReagentEntryDto,
    currentUser?: { id: number; firstName: string; lastName: string },
  ): Promise<ReagentEntryEntity> {
    const existing = await this.findByDate(dto.date);
    if (existing) {
      return this.update(Number(existing.id), {
        dosages: dto.dosages,
        notes: dto.notes,
      });
    }
    return this.create(dto, currentUser);
  }
}
