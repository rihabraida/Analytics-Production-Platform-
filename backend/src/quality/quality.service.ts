import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import type { DrizzleDB } from '../database/drizzle.provider';
import { qualityEntries, users } from '../database/schema';
import { CreateQualityEntryDto } from './dto/create-quality-entry.dto';
import { UpdateQualityEntryDto } from './dto/update-quality-entry.dto';
import type { QualityEntryEntity, QualityRowDto } from './entities/quality-entry.entity';

type QualityJoinRow = {
  quality_entries: {
    id: number;
    readingDate: string;
    rawFeed: any;
    finalProduct: any;
    expectedFinal: any;
    gainBpl: string;
    notes: string;
    createdBy: number | null;
    createdAt: Date;
    updatedAt: Date;
  };
  users: { firstName: string; lastName: string } | null;
};

const EMPTY_ROW: QualityRowDto = { bpl: '', co2: '', sio2: '', mgo: '', cd: '', h2o: '' };

function normalizeRow(input: any): QualityRowDto {
  const r = input ?? {};
  return {
    bpl: String(r.bpl ?? ''),
    co2: String(r.co2 ?? ''),
    sio2: String(r.sio2 ?? ''),
    mgo: String(r.mgo ?? ''),
    cd: String(r.cd ?? ''),
    h2o: String(r.h2o ?? ''),
  };
}

@Injectable()
export class QualityService {
  constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

  private map(row: QualityJoinRow): QualityEntryEntity {
    const e = row.quality_entries;
    return {
      id: String(e.id),
      date: typeof e.readingDate === 'string' ? e.readingDate : new Date(e.readingDate).toISOString().slice(0, 10),
      rawFeed: normalizeRow(e.rawFeed),
      finalProduct: normalizeRow(e.finalProduct),
      expectedFinal: normalizeRow(e.expectedFinal),
      gainBpl: e.gainBpl ?? '',
      notes: e.notes ?? '',
      createdBy: e.createdBy !== null ? String(e.createdBy) : null,
      createdByName: row.users ? `${row.users.firstName} ${row.users.lastName}` : null,
      createdAt: new Date(e.createdAt).toISOString(),
      updatedAt: new Date(e.updatedAt).toISOString(),
    };
  }

  async findByDate(date: string): Promise<QualityEntryEntity | null> {
    const rows = await this.db
      .select()
      .from(qualityEntries)
      .leftJoin(users, eq(qualityEntries.createdBy, users.id))
      .where(eq(qualityEntries.readingDate, date))
      .limit(1);
    if (rows.length === 0) return null;
    return this.map(rows[0] as QualityJoinRow);
  }

  async findRecent(limit = 60): Promise<QualityEntryEntity[]> {
    const rows = await this.db
      .select()
      .from(qualityEntries)
      .leftJoin(users, eq(qualityEntries.createdBy, users.id))
      .orderBy(desc(qualityEntries.readingDate))
      .limit(limit);
    return rows.map((r) => this.map(r as QualityJoinRow));
  }

  async create(
    dto: CreateQualityEntryDto,
    currentUser?: { id: number; firstName: string; lastName: string },
  ): Promise<QualityEntryEntity> {
    const existing = await this.findByDate(dto.date);
    if (existing) {
      throw new ConflictException(`Quality entry for ${dto.date} already exists — use PATCH /api/quality-entries/${existing.id}`);
    }

    const [row] = await this.db
      .insert(qualityEntries)
      .values({
        readingDate: dto.date,
        rawFeed: normalizeRow(dto.rawFeed),
        finalProduct: normalizeRow(dto.finalProduct),
        expectedFinal: normalizeRow(dto.expectedFinal),
        gainBpl: dto.gainBpl ?? '',
        notes: dto.notes ?? '',
        createdBy: currentUser?.id ?? null,
      })
      .returning();

    return this.map({
      quality_entries: row as QualityJoinRow['quality_entries'],
      users: currentUser ? { firstName: currentUser.firstName, lastName: currentUser.lastName } : null,
    });
  }

  async update(id: number, dto: UpdateQualityEntryDto): Promise<QualityEntryEntity> {
    const [existing] = await this.db
      .select()
      .from(qualityEntries)
      .where(eq(qualityEntries.id, id))
      .limit(1);
    if (!existing) throw new NotFoundException(`Quality entry #${id} not found`);

    await this.db
      .update(qualityEntries)
      .set({
        ...(dto.rawFeed !== undefined && { rawFeed: normalizeRow(dto.rawFeed) }),
        ...(dto.finalProduct !== undefined && { finalProduct: normalizeRow(dto.finalProduct) }),
        ...(dto.expectedFinal !== undefined && { expectedFinal: normalizeRow(dto.expectedFinal) }),
        ...(dto.gainBpl !== undefined && { gainBpl: dto.gainBpl }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        updatedAt: new Date(),
      })
      .where(eq(qualityEntries.id, id));

    const [joined] = await this.db
      .select()
      .from(qualityEntries)
      .leftJoin(users, eq(qualityEntries.createdBy, users.id))
      .where(eq(qualityEntries.id, id))
      .limit(1);

    return this.map(joined as QualityJoinRow);
  }

  async remove(id: number): Promise<void> {
    const [row] = await this.db
      .select()
      .from(qualityEntries)
      .where(eq(qualityEntries.id, id))
      .limit(1);
    if (!row) throw new NotFoundException(`Quality entry #${id} not found`);
    await this.db.delete(qualityEntries).where(eq(qualityEntries.id, id));
  }

  // Upsert helper: convenient for the daily form which doesn't know if the
  // record exists yet. Returns the resulting entity.
  async upsertByDate(
    dto: CreateQualityEntryDto,
    currentUser?: { id: number; firstName: string; lastName: string },
  ): Promise<QualityEntryEntity> {
    const existing = await this.findByDate(dto.date);
    if (existing) {
      return this.update(Number(existing.id), {
        rawFeed: dto.rawFeed,
        finalProduct: dto.finalProduct,
        expectedFinal: dto.expectedFinal,
        gainBpl: dto.gainBpl,
        notes: dto.notes,
      });
    }
    return this.create(dto, currentUser);
  }
}

export { EMPTY_ROW };
