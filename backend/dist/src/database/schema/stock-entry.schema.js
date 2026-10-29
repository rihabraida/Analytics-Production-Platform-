"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stockEntries = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const user_schema_1 = require("./user.schema");
exports.stockEntries = (0, pg_core_1.pgTable)('stock_entries', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    readingDate: (0, pg_core_1.date)('reading_date').notNull(),
    readingTime: (0, pg_core_1.varchar)('reading_time', { length: 5 }).notNull(),
    readings: (0, pg_core_1.jsonb)('readings').notNull(),
    createdBy: (0, pg_core_1.integer)('created_by').references(() => user_schema_1.users.id),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => [
    (0, pg_core_1.index)('stock_entries_date_idx').on(table.readingDate),
    (0, pg_core_1.index)('stock_entries_date_time_idx').on(table.readingDate, table.readingTime),
]);
//# sourceMappingURL=stock-entry.schema.js.map