import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import type { DrizzleDB } from '../database/drizzle.provider';
import { stockEntries, users } from '../database/schema';
import { CreateStockEntryDto } from './dto/create-stock-entry.dto';
import { UpdateStockEntryDto } from './dto/update-stock-entry.dto';
import type { StockEntryEntity } from './entities/stock-entry.entity';

type StockJoinRow = {
  stock_entries: {
    id: number;
    readingDate: string;
    readingTime: string;
    readings: any;
    createdBy: number | null;
    createdAt: Date;
    updatedAt: Date;
  };
  users: { firstName: string; lastName: string } | null;
};

@Injectable()
export class StockService {
  constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

  private map(row: StockJoinRow): StockEntryEntity {
    const e = row.stock_entries;
    return {
      id: String(e.id),
      date: typeof e.readingDate === 'string' ? e.readingDate : new Date(e.readingDate).toISOString().slice(0, 10),
      time: e.readingTime,
      readings: e.readings as StockEntryEntity['readings'],
      createdBy: e.createdBy !== null ? String(e.createdBy) : null,
      createdByName: row.users ? `${row.users.firstName} ${row.users.lastName}` : null,
      createdAt: new Date(e.createdAt).toISOString(),
      updatedAt: new Date(e.updatedAt).toISOString(),
    };
  }

  async findByDate(date: string): Promise<StockEntryEntity[]> {
    const rows = await this.db
      .select()
      .from(stockEntries)
      .leftJoin(users, eq(stockEntries.createdBy, users.id))
      .where(eq(stockEntries.readingDate, date))
      .orderBy(stockEntries.readingTime);
    return rows.map((r) => this.map(r as StockJoinRow));
  }

  async findRecent(limit = 200): Promise<StockEntryEntity[]> {
    const rows = await this.db
      .select()
      .from(stockEntries)
      .leftJoin(users, eq(stockEntries.createdBy, users.id))
      .orderBy(desc(stockEntries.readingDate), desc(stockEntries.readingTime))
      .limit(limit);
    return rows.map((r) => this.map(r as StockJoinRow));
  }

  async create(
    dto: CreateStockEntryDto,
    currentUser?: { id: number; firstName: string; lastName: string },
  ): Promise<StockEntryEntity> {
    const [row] = await this.db
      .insert(stockEntries)
      .values({
        readingDate: dto.date,
        readingTime: dto.time,
        readings: dto.readings,
        createdBy: currentUser?.id ?? null,
      })
      .returning();

    return this.map({
      stock_entries: row as StockJoinRow['stock_entries'],
      users: currentUser ? { firstName: currentUser.firstName, lastName: currentUser.lastName } : null,
    });
  }

  async update(id: number, dto: UpdateStockEntryDto): Promise<StockEntryEntity> {
    const [existing] = await this.db
      .select()
      .from(stockEntries)
      .where(eq(stockEntries.id, id))
      .limit(1);
    if (!existing) throw new NotFoundException(`Stock entry #${id} not found`);

    const [updated] = await this.db
      .update(stockEntries)
      .set({
        ...(dto.time !== undefined && { readingTime: dto.time }),
        ...(dto.readings !== undefined && { readings: dto.readings }),
        updatedAt: new Date(),
      })
      .where(eq(stockEntries.id, id))
      .returning();

    const [joined] = await this.db
      .select()
      .from(stockEntries)
      .leftJoin(users, eq(stockEntries.createdBy, users.id))
      .where(eq(stockEntries.id, updated.id))
      .limit(1);

    return this.map(joined as StockJoinRow);
  }

  async remove(id: number): Promise<void> {
    const [row] = await this.db
      .select()
      .from(stockEntries)
      .where(eq(stockEntries.id, id))
      .limit(1);
    if (!row) throw new NotFoundException(`Stock entry #${id} not found`);
    await this.db.delete(stockEntries).where(eq(stockEntries.id, id));
  }

  async clearDate(date: string, userId?: number): Promise<number> {
    const where = userId !== undefined
      ? and(eq(stockEntries.readingDate, date), eq(stockEntries.createdBy, userId))
      : eq(stockEntries.readingDate, date);
    const rows = await this.db.delete(stockEntries).where(where).returning({ id: stockEntries.id });
    return rows.length;
  }
}
