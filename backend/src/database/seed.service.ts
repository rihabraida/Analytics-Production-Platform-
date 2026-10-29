import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { sql, eq } from 'drizzle-orm';
import type { DrizzleDB } from './drizzle.provider';
import { permissions, roles, rolePermissions } from './schema';

// Canonical permission catalogue. Add new actions here and they'll be inserted
// on next app boot (idempotent — existing actions are left alone).
const PERMISSION_CATALOG: { action: string; description: string }[] = [
  // Users
  { action: 'create_user',     description: 'Create new users' },
  { action: 'edit_user',       description: 'Edit existing users' },
  { action: 'delete_user',     description: 'Delete users' },
  { action: 'view_users',      description: 'View user list and details' },

  // Roles & permissions (admin-only feature)
  { action: 'manage_roles',    description: 'Create, edit and assign roles' },

  // Assets / equipment
  { action: 'manage_assets',   description: 'Create/edit/delete assets' },
  { action: 'view_assets',     description: 'View asset list and details' },

  // Logbook (downtime events + shift reports)
  { action: 'view_logbook',    description: 'View logbook entries' },
  { action: 'write_logbook',   description: 'Create/edit logbook entries' },

  // Production tracking
  { action: 'view_production', description: 'View stock / quality / reagent entries' },
  { action: 'write_production',description: 'Create or edit production entries' },

  // Analytics & reports
  { action: 'view_analytics',  description: 'Access analytics dashboards' },
  { action: 'view_reports',    description: 'Access generated reports' },
  { action: 'create_reports',  description: 'Generate new reports' },
  { action: 'export_data',     description: 'Export data to CSV/Excel/PDF' },
];

// Role catalogue. Each role lists the permission actions it grants by default.
const ROLE_CATALOG: { name: string; description: string; actions: string[] }[] = [
  {
    name: 'admin',
    description: 'Full platform access including user and role management',
    actions: PERMISSION_CATALOG.map(p => p.action),
  },
  {
    name: 'manager',
    description: 'Operational oversight — analytics, reports, asset and user visibility',
    actions: [
      'view_users',
      'view_assets', 'manage_assets',
      'view_logbook', 'write_logbook',
      'view_production', 'write_production',
      'view_analytics', 'view_reports', 'create_reports', 'export_data',
    ],
  },
  {
    name: 'operator',
    description: 'Shift floor — logbook entries and production tracking',
    actions: [
      'view_assets',
      'view_logbook', 'write_logbook',
      'view_production', 'write_production',
    ],
  },
];

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

  async onModuleInit() {
    try {
      await this.seedPermissions();
      await this.seedRoles();
      this.logger.log('Default roles & permissions ensured');
    } catch (err) {
      this.logger.error('Seed failed', err instanceof Error ? err.stack : err);
    }
  }

  private async seedPermissions() {
    if (PERMISSION_CATALOG.length === 0) return;

    // Insert any missing permissions (do-nothing on conflict).
    await this.db
      .insert(permissions)
      .values(PERMISSION_CATALOG.map(p => ({
        action: p.action,
        description: p.description,
      })))
      .onConflictDoNothing({ target: permissions.action });
  }

  private async seedRoles() {
    // Map action -> id for the role-permission join
    const allPerms = await this.db.select().from(permissions);
    const permIdByAction = new Map(allPerms.map(p => [p.action, p.id]));

    for (const role of ROLE_CATALOG) {
      const existing = await this.db
        .select()
        .from(roles)
        .where(eq(roles.name, role.name))
        .limit(1);

      let roleId: number;
      if (existing.length === 0) {
        const [inserted] = await this.db
          .insert(roles)
          .values({ name: role.name, description: role.description })
          .returning();
        roleId = inserted.id;
      } else {
        roleId = existing[0].id;
        // Keep description in sync with catalog.
        await this.db
          .update(roles)
          .set({ description: role.description, updatedAt: new Date() })
          .where(eq(roles.id, roleId));
      }

      // Compute desired permission ids for this role.
      const desiredIds = role.actions
        .map(a => permIdByAction.get(a))
        .filter((id): id is number => typeof id === 'number');

      if (desiredIds.length === 0) continue;

      // Insert any missing role-permission rows (do-nothing on conflict).
      await this.db
        .insert(rolePermissions)
        .values(desiredIds.map(pid => ({ roleId, permissionId: pid })))
        .onConflictDoNothing();
    }
  }
}
