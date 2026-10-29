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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const users_service_1 = require("../users/users.service");
const schema_1 = require("../database/schema");
const drizzle_orm_1 = require("drizzle-orm");
const refresh_token_service_1 = require("../refresh-token/refresh-token.service");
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
let AuthService = class AuthService {
    usersService;
    jwtService;
    refreshTokenService;
    db;
    constructor(usersService, jwtService, refreshTokenService, db) {
        this.usersService = usersService;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.db = db;
    }
    async signOut(userId) {
        const revoked = await this.refreshTokenService.revokeAllForUser(userId);
        return { ok: true, revoked };
    }
    async register(dto) {
        const user = await this.usersService.create(dto);
        return user;
    }
    async login(user) {
        const payload = {
            sub: user.id,
            email: user.email,
        };
        const [roleRow] = await this.db
            .select({ name: schema_1.roles.name })
            .from(schema_1.roles)
            .where((0, drizzle_orm_1.eq)(schema_1.roles.id, user.roleId))
            .limit(1);
        const permRows = await this.db
            .select({ action: schema_1.permissions.action })
            .from(schema_1.rolePermissions)
            .innerJoin(schema_1.permissions, (0, drizzle_orm_1.eq)(schema_1.permissions.id, schema_1.rolePermissions.permissionId))
            .where((0, drizzle_orm_1.eq)(schema_1.rolePermissions.roleId, user.roleId));
        const permissionActions = permRows.map((p) => p.action);
        return {
            accessToken: this.jwtService.sign(payload),
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phoneNumber,
                phoneNumber: user.phoneNumber,
                roleId: user.roleId,
                role: (roleRow?.name ?? 'operator').toUpperCase(),
                roleName: (roleRow?.name ?? 'operator').toUpperCase(),
                primarySite: user.primarySite ?? '',
                zone: user.zone ?? '',
                siteId: SITE_IDS[(user.primarySite ?? '').toLowerCase()] ?? (user.primarySite ?? ''),
                zoneId: ZONE_IDS[(user.zone ?? '').toLowerCase()] ?? (user.zone ?? ''),
                permissions: permissionActions,
                permissionIds: permissionActions,
                isActive: user.isActive,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt,
            },
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(3, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [users_service_1.UsersService,
        jwt_1.JwtService,
        refresh_token_service_1.RefreshTokenService, Object])
], AuthService);
//# sourceMappingURL=auth.service.js.map