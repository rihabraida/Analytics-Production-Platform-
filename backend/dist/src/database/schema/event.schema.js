"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.events = exports.timeUsageEnum = exports.downtimeReasonEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const area_schema_1 = require("./area.schema");
const department_schema_1 = require("./department.schema");
const equipment_schema_1 = require("./equipment.schema");
const user_schema_1 = require("./user.schema");
exports.downtimeReasonEnum = (0, pg_core_1.pgEnum)('downtime_reason', [
    'BREAKDOWN',
    'PLANNED_MAINTENANCE',
    'NO_DEMAND',
    'CHANGEOVER',
    'QUALITY_ISSUE',
    'WAITING_MATERIAL',
    'WAITING_OPERATOR',
    'OTHER',
]);
exports.timeUsageEnum = (0, pg_core_1.pgEnum)('time_usage', [
    'PRODUCTIVE',
    'PLANNED_DOWNTIME',
    'UNPLANNED_DOWNTIME',
    'IDLE',
    'NO_DEMAND',
]);
exports.events = (0, pg_core_1.pgTable)('events', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    areaId: (0, pg_core_1.integer)('area_id').references(() => area_schema_1.areas.id).notNull(),
    departmentId: (0, pg_core_1.integer)('department_id').references(() => department_schema_1.departments.id),
    equipmentId: (0, pg_core_1.integer)('equipment_id').references(() => equipment_schema_1.equipment.id),
    createdBy: (0, pg_core_1.integer)('created_by').references(() => user_schema_1.users.id),
    isFullStop: (0, pg_core_1.boolean)('is_full_stop').default(false).notNull(),
    reason: (0, exports.downtimeReasonEnum)('reason'),
    timeUsage: (0, exports.timeUsageEnum)('time_usage'),
    from: (0, pg_core_1.timestamp)('from').notNull(),
    to: (0, pg_core_1.timestamp)('to'),
    description: (0, pg_core_1.varchar)('description', { length: 1000 }).default(''),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => [
    (0, pg_core_1.index)('events_from_idx').on(table.from),
    (0, pg_core_1.index)('events_to_idx').on(table.to),
    (0, pg_core_1.index)('events_time_usage_idx').on(table.timeUsage),
    (0, pg_core_1.index)('events_reason_idx').on(table.reason),
    (0, pg_core_1.index)('events_area_from_idx').on(table.areaId, table.from),
    (0, pg_core_1.index)('events_equipment_from_idx').on(table.equipmentId, table.from),
]);
//# sourceMappingURL=event.schema.js.map