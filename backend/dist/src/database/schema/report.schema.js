"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reports = exports.reportStatusEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const user_schema_1 = require("./user.schema");
exports.reportStatusEnum = (0, pg_core_1.pgEnum)('report_status', [
    'DRAFT',
    'GENERATING',
    'READY',
    'FAILED',
]);
exports.reports = (0, pg_core_1.pgTable)('reports', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    title: (0, pg_core_1.varchar)('title', { length: 200 }).notNull(),
    site: (0, pg_core_1.varchar)('site', { length: 100 }).default('BBP').notNull(),
    rangeStart: (0, pg_core_1.timestamp)('range_start').notNull(),
    rangeEnd: (0, pg_core_1.timestamp)('range_end').notNull(),
    dayShiftEngineer: (0, pg_core_1.varchar)('day_shift_engineer', { length: 200 }),
    nightShiftEngineer: (0, pg_core_1.varchar)('night_shift_engineer', { length: 200 }),
    sections: (0, pg_core_1.jsonb)('sections').notNull().default([]),
    filters: (0, pg_core_1.jsonb)('filters').notNull().default({}),
    status: (0, exports.reportStatusEnum)('status').default('DRAFT').notNull(),
    pdfPath: (0, pg_core_1.varchar)('pdf_path', { length: 500 }),
    errorMsg: (0, pg_core_1.text)('error_msg'),
    createdBy: (0, pg_core_1.integer)('created_by').references(() => user_schema_1.users.id),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
});
//# sourceMappingURL=report.schema.js.map