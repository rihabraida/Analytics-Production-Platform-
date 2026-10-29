"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const bcrypt = __importStar(require("bcrypt"));
const schema_1 = require("../database/schema");
const SITE_LABELS = {
    jorf: 'Jorf Lasfar',
    khouribga: 'Khouribga',
    benguerir: 'Benguerir',
    safi: 'Safi',
};
const ZONE_LABELS = {
    global: 'Global',
    flotation: 'Flotation',
    milling: 'Milling',
    logistics: 'Logistics',
};
const SITE_IDS = Object.fromEntries(Object.entries(SITE_LABELS).map(([id, label]) => [label.toLowerCase(), id]));
const ZONE_IDS = Object.fromEntries(Object.entries(ZONE_LABELS).map(([id, label]) => [label.toLowerCase(), id]));
let UsersService = class UsersService {
    db;
    constructor(db) {
        this.db = db;
    }
    normalizeRoleName(roleName) {
        return roleName?.trim().toLowerCase();
    }
    resolveSiteLabel(siteId, primarySite) {
        const raw = (siteId ?? primarySite ?? '').trim();
        if (!raw)
            return undefined;
        return SITE_LABELS[raw] ?? raw;
    }
    resolveZoneLabel(zoneId, zone) {
        const raw = (zoneId ?? zone ?? '').trim();
        if (!raw)
            return undefined;
        return ZONE_LABELS[raw] ?? raw;
    }
    toSiteId(primarySite) {
        const key = primarySite?.trim().toLowerCase();
        if (!key)
            return '';
        return SITE_IDS[key] ?? key;
    }
    toZoneId(zone) {
        const key = zone?.trim().toLowerCase();
        if (!key)
            return '';
        return ZONE_IDS[key] ?? key;
    }
    async getRoleRow(roleId) {
        const [roleRow] = await this.db
            .select({ id: schema_1.roles.id, name: schema_1.roles.name })
            .from(schema_1.roles)
            .where((0, drizzle_orm_1.eq)(schema_1.roles.id, roleId))
            .limit(1);
        return roleRow;
    }
    async getPermissionIds(roleId) {
        const rows = await this.db
            .select({ permissionId: schema_1.rolePermissions.permissionId })
            .from(schema_1.rolePermissions)
            .where((0, drizzle_orm_1.eq)(schema_1.rolePermissions.roleId, roleId));
        return rows.map(row => String(row.permissionId));
    }
    async mapUser(user) {
        const roleRow = await this.getRoleRow(user.roleId);
        const permissionIds = await this.getPermissionIds(user.roleId);
        const roleName = (roleRow?.name ?? '').toUpperCase();
        const primarySite = user.primarySite ?? '';
        const zone = user.zone ?? '';
        return {
            id: String(user.id),
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phoneNumber,
            phoneNumber: user.phoneNumber,
            role: roleName,
            roleName,
            roleId: user.roleId,
            primarySite,
            zone: zone || undefined,
            siteId: this.toSiteId(primarySite),
            zoneId: this.toZoneId(zone),
            permissionIds,
            status: user.isActive ? 'ACTIVE' : 'INACTIVE',
            lastActivity: user.updatedAt ? new Date(user.updatedAt).toISOString() : new Date(user.createdAt).toISOString(),
        };
    }
    async resolveRoleId(dto) {
        if (typeof dto.roleId === 'number')
            return dto.roleId;
        const normalized = this.normalizeRoleName(dto.roleName);
        if (!normalized) {
            throw new common_1.BadRequestException('roleName or roleId is required');
        }
        const [roleRow] = await this.db
            .select({ id: schema_1.roles.id })
            .from(schema_1.roles)
            .where((0, drizzle_orm_1.eq)(schema_1.roles.name, normalized))
            .limit(1);
        if (!roleRow) {
            throw new common_1.BadRequestException(`Unknown role: ${dto.roleName}`);
        }
        return roleRow.id;
    }
    normalizePhone(dto) {
        const phone = String(dto.phone ?? dto.phoneNumber ?? '').trim();
        return phone;
    }
    async buildInsertValues(dto) {
        const roleId = await this.resolveRoleId(dto);
        return {
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            email: dto.email.trim().toLowerCase(),
            password: await bcrypt.hash(dto.password, 10),
            roleId,
            phoneNumber: this.normalizePhone(dto),
            primarySite: this.resolveSiteLabel(dto.siteId),
            zone: this.resolveZoneLabel(dto.zoneId),
        };
    }
    async findByEmail(email) {
        const result = await this.db
            .select()
            .from(schema_1.users)
            .where((0, drizzle_orm_1.eq)(schema_1.users.email, email))
            .limit(1);
        return result[0];
    }
    async findById(id) {
        const result = await this.db
            .select()
            .from(schema_1.users)
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, id))
            .limit(1);
        return result[0];
    }
    async findAll() {
        const rows = await this.db.select().from(schema_1.users);
        console.log(`Fetched ${rows.length} users from the database.`);
        return Promise.all(rows.map(row => this.mapUser(row)));
    }
    async findOne(id) {
        const user = await this.findById(id);
        return user ? this.mapUser(user) : undefined;
    }
    async create(dto) {
        const existing = await this.findByEmail(dto.email);
        console.log('Checking for existing user with email:', dto.email, 'Found:', !!existing);
        if (existing)
            throw new common_1.ConflictException('Email already in use');
        const values = await this.buildInsertValues(dto);
        console.log('Inserting user with values:', values);
        const result = await this.db
            .insert(schema_1.users)
            .values(values)
            .returning();
        return this.mapUser(result[0]);
    }
    async update(id, dto) {
        const existing = await this.findById(id);
        if (!existing)
            throw new Error('User not found');
        if (dto.email && dto.email !== existing.email) {
            const emailTaken = await this.findByEmail(dto.email);
            if (emailTaken)
                throw new common_1.ConflictException('Email already in use');
        }
        let passwordHash;
        if (dto.password) {
            passwordHash = await bcrypt.hash(dto.password, 10);
        }
        const roleId = dto.roleId ?? (dto.roleName ? await this.resolveRoleId(dto) : existing.roleId);
        const phoneNumber = dto.phone ?? dto.phoneNumber ?? existing.phoneNumber;
        const result = await this.db
            .update(schema_1.users)
            .set({
            firstName: dto.firstName ?? existing.firstName,
            lastName: dto.lastName ?? existing.lastName,
            email: dto.email?.trim().toLowerCase() ?? existing.email,
            roleId,
            phoneNumber: this.normalizePhone({ phone: phoneNumber }),
            primarySite: dto.siteId !== undefined ? this.resolveSiteLabel(dto.siteId) : existing.primarySite,
            zone: dto.zoneId !== undefined ? this.resolveZoneLabel(dto.zoneId) : existing.zone,
            ...(passwordHash ? { password: passwordHash } : {}),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, id))
            .returning();
        return this.mapUser(result[0]);
    }
    async remove(id) {
        await this.db
            .delete(schema_1.users)
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, id));
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], UsersService);
//# sourceMappingURL=users.service.js.map