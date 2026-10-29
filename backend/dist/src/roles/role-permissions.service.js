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
exports.RolePermissionsService = void 0;
const common_1 = require("@nestjs/common");
const schema_1 = require("../database/schema");
const drizzle_orm_1 = require("drizzle-orm");
let RolePermissionsService = class RolePermissionsService {
    db;
    constructor(db) {
        this.db = db;
    }
    async setPermissions(roleId, permissionIds) {
        await this.db
            .delete(schema_1.rolePermissions)
            .where((0, drizzle_orm_1.eq)(schema_1.rolePermissions.roleId, roleId));
        if (!permissionIds.length)
            return [];
        return this.db
            .insert(schema_1.rolePermissions)
            .values(permissionIds.map(pid => ({ roleId, permissionId: pid })))
            .returning();
    }
    async getPermissionIds(roleId) {
        const rows = await this.db
            .select()
            .from(schema_1.rolePermissions)
            .where((0, drizzle_orm_1.eq)(schema_1.rolePermissions.roleId, roleId));
        return rows.map(r => r.permissionId);
    }
};
exports.RolePermissionsService = RolePermissionsService;
exports.RolePermissionsService = RolePermissionsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], RolePermissionsService);
//# sourceMappingURL=role-permissions.service.js.map