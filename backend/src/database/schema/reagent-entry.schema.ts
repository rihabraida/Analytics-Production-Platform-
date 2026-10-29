import { pgTable, serial, integer, jsonb, varchar, timestamp, date, uniqueIndex } from 'drizzle-orm/pg-core';
import { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { users } from './user.schema';

export const reagentEntries = pgTable(
  'reagent_entries',
  {
    id: serial('id').primaryKey(),
    readingDate: date('reading_date').notNull(),
    dosages: jsonb('dosages').notNull(),
    notes: varchar('notes', { length: 1000 }).notNull().default(''),
    createdBy: integer('created_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('reagent_entries_date_unique').on(table.readingDate),
  ],
);

export type ReagentEntry = InferSelectModel<typeof reagentEntries>;
export type NewReagentEntry = InferInsertModel<typeof reagentEntries>;

export type ReagentDosage = {
  value: string;
  target: string;
};

export type ReagentDosages = Record<string, ReagentDosage>;
