import { pgTable, serial, integer, jsonb, varchar, timestamp, date, index } from 'drizzle-orm/pg-core';
import { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { users } from './user.schema';

export const stockEntries = pgTable(
  'stock_entries',
  {
    id: serial('id').primaryKey(),
    readingDate: date('reading_date').notNull(),
    readingTime: varchar('reading_time', { length: 5 }).notNull(),
    readings: jsonb('readings').notNull(),
    createdBy: integer('created_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('stock_entries_date_idx').on(table.readingDate),
    index('stock_entries_date_time_idx').on(table.readingDate, table.readingTime),
  ],
);

export type StockEntry = InferSelectModel<typeof stockEntries>;
export type NewStockEntry = InferInsertModel<typeof stockEntries>;

export type StockReadings = Record<
  string,
  { type: string; totalizer: string }
>;
