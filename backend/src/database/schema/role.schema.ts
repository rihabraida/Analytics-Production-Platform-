
import { pgTable } from "drizzle-orm/pg-core";
import * as t from "drizzle-orm/pg-core";
import { permissions } from "./permission.schema";


export const roles = pgTable(
  'roles',
  {
    id:          t.integer('id').primaryKey().generatedAlwaysAsIdentity(),
    name:        t.text('name').notNull(),        // e.g. "admin", "operator"
    description: t.text('description'),
    createdAt:   t.timestamp('created_at').notNull().defaultNow(),
    updatedAt:   t.timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    t.uniqueIndex('name_index').on(table.name),
  ],
);
 
export type Role    = typeof roles.$inferSelect;
export type NewRole = typeof roles.$inferInsert;
