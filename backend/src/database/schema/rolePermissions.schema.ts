import { pgTable } from 'drizzle-orm/pg-core';
import * as t from 'drizzle-orm/pg-core';
import { roles } from './role.schema';
import { permissions } from './permission.schema';


export const rolePermissions = pgTable(
  'role_permissions',
  {
    roleId:       t.integer('role_id').notNull().references(() => roles.id, { onDelete: 'cascade' }),
    permissionId: t.integer('permission_id').notNull().references(() => permissions.id, { onDelete: 'cascade' }),
  },
  (table) => [
    // composite primary key — a role can't have the same permission twice
    t.primaryKey({ columns: [table.roleId, table.permissionId] }),
  ],
);
 
export type RolePermission    = typeof rolePermissions.$inferSelect;
export type NewRolePermission = typeof rolePermissions.$inferInsert;
 