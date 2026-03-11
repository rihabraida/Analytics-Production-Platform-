import { pgTable } from 'drizzle-orm/pg-core';
import * as t from 'drizzle-orm/pg-core';
import { users } from './user.schema';

export const refreshTokens = pgTable('refresh_tokens', {
  id: t.integer('id').primaryKey().generatedAlwaysAsIdentity(),
  token: t.text('token').notNull(),
  userId: t
    .integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  isRevoked: t.boolean('is_revoked').notNull().default(false),
  expiresAt: t.timestamp('expires_at').notNull(),
  createdAt: t.timestamp('created_at').notNull().defaultNow(),
});

export type RefreshToken = typeof refreshTokens.$inferSelect;
export type NewRefreshToken = typeof refreshTokens.$inferInsert;
