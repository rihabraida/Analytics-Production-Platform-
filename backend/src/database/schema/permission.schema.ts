 
import {pgTable} from 'drizzle-orm/pg-core';
import * as t from 'drizzle-orm/pg-core';

export const permissions = pgTable(
  'permissions',
  {
    id:          t.integer('id').primaryKey().generatedAlwaysAsIdentity(),
    action:      t.varchar('action', { length: 255 }).notNull(),  // e.g. "create_user"
    description: t.text('description'),
    createdAt:   t.timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    t.uniqueIndex('action_index').on(table.action),
  ],
);
 
export type Permission    = typeof permissions.$inferSelect;
export type NewPermission = typeof permissions.$inferInsert;
 