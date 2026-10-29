import { pgTable, serial, integer, varchar, timestamp, date, pgEnum, index } from 'drizzle-orm/pg-core';
import { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { users } from './user.schema';
import { areas } from './area.schema';

export const shiftPeriodEnum = pgEnum('shift_period', ['DAY', 'NIGHT']);

export const shiftLogs = pgTable(
  'shift_logs',
  {
    id: serial('id').primaryKey(),
    shiftDate: date('shift_date').notNull(),
    period: shiftPeriodEnum('period').notNull(),
    areaId: integer('area_id').references(() => areas.id).notNull(),
    startAt: timestamp('start_at').notNull(),
    endAt: timestamp('end_at').notNull(),
    notes: varchar('notes', { length: 2000 }).default('').notNull(),
    instructions: varchar('instructions', { length: 2000 }).default('').notNull(),
    createdBy: integer('created_by').references(() => users.id).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('shift_logs_date_idx').on(table.shiftDate),
    index('shift_logs_start_idx').on(table.startAt),
    index('shift_logs_area_date_idx').on(table.areaId, table.shiftDate),
  ],
);

export type ShiftLog = InferSelectModel<typeof shiftLogs>;
export type NewShiftLog = InferInsertModel<typeof shiftLogs>;
