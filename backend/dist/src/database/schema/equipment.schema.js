"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.equipment = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const area_schema_1 = require("./area.schema");
exports.equipment = (0, pg_core_1.pgTable)('equipment', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 255 }).notNull(),
    areaId: (0, pg_core_1.integer)('area_id').references(() => area_schema_1.areas.id).notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
});
//# sourceMappingURL=equipment.schema.js.map