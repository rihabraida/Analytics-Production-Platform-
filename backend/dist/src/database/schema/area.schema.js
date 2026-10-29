"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.areas = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
exports.areas = (0, pg_core_1.pgTable)('areas', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 255 }).notNull().unique(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
});
//# sourceMappingURL=area.schema.js.map