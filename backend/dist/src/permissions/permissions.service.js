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
exports.PermissionsService = void 0;
const common_1 = require("@nestjs/common");
const permission_schema_1 = require("../database/schema/permission.schema");
const conditions_1 = require("drizzle-orm/sql/expressions/conditions");
let PermissionsService = class PermissionsService {
    db;
    constructor(db) {
        this.db = db;
    }
    async create(createPermissionDto) {
        const excistedPermission = await this.findByAction(createPermissionDto.action);
        if (excistedPermission) {
            throw new Error('Permission already exists');
        }
        const result = await this.db
            .insert(permission_schema_1.permissions)
            .values({
            action: createPermissionDto.action,
            description: createPermissionDto.description,
        })
            .returning();
        return result[0];
    }
    findByAction(action) {
        return this.db
            .select()
            .from(permission_schema_1.permissions)
            .where((0, conditions_1.eq)(permission_schema_1.permissions.action, action))
            .limit(1)
            .then((res) => res[0]);
    }
    findAll() {
        return this.db.select().from(permission_schema_1.permissions);
    }
    findOne(id) {
        return this.db
            .select()
            .from(permission_schema_1.permissions)
            .where((0, conditions_1.eq)(permission_schema_1.permissions.id, id))
            .limit(1)
            .then((res) => res[0]);
    }
    update(id, updatePermissionDto) {
        return this.db
            .update(permission_schema_1.permissions)
            .set({
            action: updatePermissionDto.action,
            description: updatePermissionDto.description,
        })
            .where((0, conditions_1.eq)(permission_schema_1.permissions.id, id))
            .returning();
    }
    remove(id) {
        return this.db
            .delete(permission_schema_1.permissions)
            .where((0, conditions_1.eq)(permission_schema_1.permissions.id, id))
            .returning();
    }
};
exports.PermissionsService = PermissionsService;
exports.PermissionsService = PermissionsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], PermissionsService);
//# sourceMappingURL=permissions.service.js.map