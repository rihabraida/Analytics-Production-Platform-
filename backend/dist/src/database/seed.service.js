"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var SeedService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SeedService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("./schema");
const PERMISSION_CATALOG = [
    { action: 'create_user', description: 'Create new users' },
    { action: 'edit_user', description: 'Edit existing users' },
    { action: 'delete_user', description: 'Delete users' },
    { action: 'view_users', description: 'View user list and details' },
    { action: 'manage_roles', description: 'Create, edit and assign roles' },
    { action: 'manage_assets', description: 'Create/edit/delete assets' },
    { action: 'view_assets', description: 'View asset list and details' },
    { action: 'view_logbook', description: 'View logbook entries' },
    { action: 'write_logbook', description: 'Create/edit logbook entries' },
    { action: 'view_production', description: 'View stock / quality / reagent entries' },
    { action: 'write_production', description: 'Create or edit production entries' },
    { action: 'view_analytics', description: 'Access analytics dashboards' },
    { action: 'view_reports', description: 'Access generated reports' },
    { action: 'create_reports', description: 'Generate new reports' },
    { action: 'export_data', description: 'Export data to CSV/Excel/PDF' },
];
const ROLE_CATALOG = [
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
let SeedService = SeedService_1 = class SeedService {
    db;
    logger = new common_1.Logger(SeedService_1.name);
    constructor(db) {
        this.db = db;
    }
    async onModuleInit() {
        try {
            await this.seedPermissions();
            await this.seedRoles();
            this.logger.log('Default roles & permissions ensured');
        }
        catch (err) {
            this.logger.error('Seed failed', err instanceof Error ? err.stack : err);
        }
    }
    async seedPermissions() {
        if (PERMISSION_CATALOG.length === 0)
            return;
        await this.db
            .insert(schema_1.permissions)
            .values(PERMISSION_CATALOG.map(p => ({
            action: p.action,
            description: p.description,
        })))
            .onConflictDoNothing({ target: schema_1.permissions.action });
    }
    async seedRoles() {
        const allPerms = await this.db.select().from(schema_1.permissions);
        const permIdByAction = new Map(allPerms.map(p => [p.action, p.id]));
        for (const role of ROLE_CATALOG) {
            const existing = await this.db
                .select()
                .from(schema_1.roles)
                .where((0, drizzle_orm_1.eq)(schema_1.roles.name, role.name))
                .limit(1);
            let roleId;
            if (existing.length === 0) {
                const [inserted] = await this.db
                    .insert(schema_1.roles)
                    .values({ name: role.name, description: role.description })
                    .returning();
                roleId = inserted.id;
            }
            else {
                roleId = existing[0].id;
                await this.db
                    .update(schema_1.roles)
                    .set({ description: role.description, updatedAt: new Date() })
                    .where((0, drizzle_orm_1.eq)(schema_1.roles.id, roleId));
            }
            const desiredIds = role.actions
                .map(a => permIdByAction.get(a))
                .filter((id) => typeof id === 'number');
            if (desiredIds.length === 0)
                continue;
            await this.db
                .insert(schema_1.rolePermissions)
                .values(desiredIds.map(pid => ({ roleId, permissionId: pid })))
                .onConflictDoNothing();
        }
    }
};
exports.SeedService = SeedService;
exports.SeedService = SeedService = SeedService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], SeedService);
//# sourceMappingURL=seed.service.js.map