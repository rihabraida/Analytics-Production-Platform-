"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shiftLogs = exports.shiftPeriodEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const user_schema_1 = require("./user.schema");
const area_schema_1 = require("./area.schema");
exports.shiftPeriodEnum = (0, pg_core_1.pgEnum)('shift_period', ['DAY', 'NIGHT']);
exports.shiftLogs = (0, pg_core_1.pgTable)('shift_logs', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    shiftDate: (0, pg_core_1.date)('shift_date').notNull(),
    period: (0, exports.shiftPeriodEnum)('period').notNull(),
    areaId: (0, pg_core_1.integer)('area_id').references(() => area_schema_1.areas.id).notNull(),
    startAt: (0, pg_core_1.timestamp)('start_at').notNull(),
    endAt: (0, pg_core_1.timestamp)('end_at').notNull(),
    notes: (0, pg_core_1.varchar)('notes', { length: 2000 }).default('').notNull(),
    instructions: (0, pg_core_1.varchar)('instructions', { length: 2000 }).default('').notNull(),
    createdBy: (0, pg_core_1.integer)('created_by').references(() => user_schema_1.users.id).notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => [
    (0, pg_core_1.index)('shift_logs_date_idx').on(table.shiftDate),
    (0, pg_core_1.index)('shift_logs_start_idx').on(table.startAt),
    (0, pg_core_1.index)('shift_logs_area_date_idx').on(table.areaId, table.shiftDate),
]);
//# sourceMappingURL=shift-log.schema.js.map