import { pgTable, serial, integer, varchar, timestamp, pgEnum, jsonb, text } from 'drizzle-orm/pg-core';
import { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { users } from './user.schema';

export const reportStatusEnum = pgEnum('report_status', [
  'DRAFT',
  'GENERATING',
  'READY',
  'FAILED',
]);

export const reports = pgTable('reports', {
  id:        serial('id').primaryKey(),
  title:     varchar('title', { length: 200 }).notNull(),
  site:      varchar('site',  { length: 100 }).default('BBP').notNull(),

  // Period covered by the report (used by section data fetchers)
  rangeStart: timestamp('range_start').notNull(),
  rangeEnd:   timestamp('range_end').notNull(),

  // Engineers attribution (free-text — matches BBP PDF cover)
  dayShiftEngineer:   varchar('day_shift_engineer',   { length: 200 }),
  nightShiftEngineer: varchar('night_shift_engineer', { length: 200 }),

  // Sections is an ordered list of { id: string; enabled: boolean }
  // Filters is a free-form JSON for section-specific filters (e.g. areaId)
  sections: jsonb('sections').notNull().default([]),
  filters:  jsonb('filters').notNull().default({}),

  status:   reportStatusEnum('status').default('DRAFT').notNull(),

  // Path on disk to the generated PDF (relative to backend uploads dir)
  pdfPath:   varchar('pdf_path', { length: 500 }),
  errorMsg:  text('error_msg'),

  createdBy:  integer('created_by').references(() => users.id),
  createdAt:  timestamp('created_at').defaultNow().notNull(),
  updatedAt:  timestamp('updated_at').defaultNow().notNull(),
});

export type Report       = InferSelectModel<typeof reports>;
export type ReportInsert = InferInsertModel<typeof reports>;
