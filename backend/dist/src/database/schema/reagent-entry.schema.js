"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reagentEntries = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const user_schema_1 = require("./user.schema");
exports.reagentEntries = (0, pg_core_1.pgTable)('reagent_entries', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    readingDate: (0, pg_core_1.date)('reading_date').notNull(),
    dosages: (0, pg_core_1.jsonb)('dosages').notNull(),
    notes: (0, pg_core_1.varchar)('notes', { length: 1000 }).notNull().default(''),
    createdBy: (0, pg_core_1.integer)('created_by').references(() => user_schema_1.users.id),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => [
    (0, pg_core_1.uniqueIndex)('reagent_entries_date_unique').on(table.readingDate),
]);
//# sourceMappingURL=reagent-entry.schema.js.map