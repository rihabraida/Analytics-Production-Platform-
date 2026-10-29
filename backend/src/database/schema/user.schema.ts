import { pgTable } from 'drizzle-orm/pg-core';
import * as t from 'drizzle-orm/pg-core';
import { roles } from './role.schema';

export const users = pgTable(
  'users',
  {
    id:          t.integer('id').primaryKey().generatedAlwaysAsIdentity(),
    firstName:   t.text('first_name').notNull(),
    lastName:    t.text('last_name').notNull(),
    email:       t.varchar('email', { length: 255 }).notNull(),
    phoneNumber: t.varchar('phone_number', { length: 20 }).notNull(),
    primarySite: t.text('primary_site'),
    zone:        t.text('zone'),
    password:    t.text('password').notNull(),
    roleId:      t.integer('role_id').notNull().references(() => roles.id),
    isActive:    t.boolean('is_active').notNull().default(true),
    createdAt:   t.timestamp('created_at').notNull().defaultNow(),
    updatedAt:   t.timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    t.uniqueIndex('email_index').on(table.email),
  ],
);
 
export type User    = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
 
