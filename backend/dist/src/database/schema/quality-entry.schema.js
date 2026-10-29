"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.qualityEntries = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const user_schema_1 = require("./user.schema");
exports.qualityEntries = (0, pg_core_1.pgTable)('quality_entries', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    readingDate: (0, pg_core_1.date)('reading_date').notNull(),
    rawFeed: (0, pg_core_1.jsonb)('raw_feed').notNull(),
    finalProduct: (0, pg_core_1.jsonb)('final_product').notNull(),
    expectedFinal: (0, pg_core_1.jsonb)('expected_final').notNull(),
    gainBpl: (0, pg_core_1.varchar)('gain_bpl', { length: 16 }).notNull().default(''),
    notes: (0, pg_core_1.varchar)('notes', { length: 1000 }).notNull().default(''),
    createdBy: (0, pg_core_1.integer)('created_by').references(() => user_schema_1.users.id),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => [
    (0, pg_core_1.uniqueIndex)('quality_entries_date_unique').on(table.readingDate),
]);
//# sourceMappingURL=quality-entry.schema.js.map