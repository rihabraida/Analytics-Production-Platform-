import { pgTable, serial, integer, jsonb, varchar, timestamp, date, uniqueIndex } from 'drizzle-orm/pg-core';
import { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { users } from './user.schema';

export const qualityEntries = pgTable(
  'quality_entries',
  {
    id: serial('id').primaryKey(),
    readingDate: date('reading_date').notNull(),
    rawFeed: jsonb('raw_feed').notNull(),
    finalProduct: jsonb('final_product').notNull(),
    expectedFinal: jsonb('expected_final').notNull(),
    gainBpl: varchar('gain_bpl', { length: 16 }).notNull().default(''),
    notes: varchar('notes', { length: 1000 }).notNull().default(''),
    createdBy: integer('created_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('quality_entries_date_unique').on(table.readingDate),
  ],
);

export type QualityEntry = InferSelectModel<typeof qualityEntries>;
export type NewQualityEntry = InferInsertModel<typeof qualityEntries>;

export type QualityRow = {
  bpl: string;
  co2: string;
  sio2: string;
  mgo: string;
  cd: string;
  h2o: string;
};
