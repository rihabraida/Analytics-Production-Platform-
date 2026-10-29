// src/roles/role-permissions.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { rolePermissions, roles, permissions } from 'src/database/schema';
import { eq } from 'drizzle-orm';
import type { DrizzleDB } from 'src/database/drizzle.provider';

@Injectable()
export class RolePermissionsService {
  constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

  // assign permissions to a role (replaces all existing)
  async setPermissions(roleId: number, permissionIds: number[]) {
    // delete existing
    await this.db
      .delete(rolePermissions)
      .where(eq(rolePermissions.roleId, roleId))

    if (!permissionIds.length) return []

    // insert new
    return this.db
      .insert(rolePermissions)
      .values(permissionIds.map(pid => ({ roleId, permissionId: pid })))
      .returning()
  }

  // get permission ids for a role
  async getPermissionIds(roleId: number): Promise<number[]> {
    const rows = await this.db
      .select()
      .from(rolePermissions)
      .where(eq(rolePermissions.roleId, roleId))
    return rows.map(r => r.permissionId)
  }
}