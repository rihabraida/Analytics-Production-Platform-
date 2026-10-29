import { pgTable, serial, integer, boolean, timestamp, varchar, pgEnum, index } from 'drizzle-orm/pg-core';
import { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { areas } from './area.schema';
import { departments } from './department.schema';
import { equipment } from './equipment.schema';
import { users } from './user.schema';

export const downtimeReasonEnum = pgEnum('downtime_reason', [
  'BREAKDOWN',
  'PLANNED_MAINTENANCE',
  'NO_DEMAND',
  'CHANGEOVER',
  'QUALITY_ISSUE',
  'WAITING_MATERIAL',
  'WAITING_OPERATOR',
  'OTHER',
]);

export const timeUsageEnum = pgEnum('time_usage', [
  'PRODUCTIVE',
  'PLANNED_DOWNTIME',
  'UNPLANNED_DOWNTIME',
  'IDLE',
  'NO_DEMAND',
]);

export const events = pgTable(
  'events',
  {
    id: serial('id').primaryKey(),
    areaId: integer('area_id').references(() => areas.id).notNull(),
    departmentId: integer('department_id').references(() => departments.id),
    equipmentId: integer('equipment_id').references(() => equipment.id),
    createdBy: integer('created_by').references(() => users.id),
    isFullStop: boolean('is_full_stop').default(false).notNull(),
    reason: downtimeReasonEnum('reason'),
    timeUsage: timeUsageEnum('time_usage'),
    from: timestamp('from').notNull(),
    to: timestamp('to'),
    description: varchar('description', { length: 1000 }).default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('events_from_idx').on(table.from),
    index('events_to_idx').on(table.to),
    index('events_time_usage_idx').on(table.timeUsage),
    index('events_reason_idx').on(table.reason),
    index('events_area_from_idx').on(table.areaId, table.from),
    index('events_equipment_from_idx').on(table.equipmentId, table.from),
  ],
);

export type Event = InferSelectModel<typeof events>;
export type NewEvent = InferInsertModel<typeof events>;
