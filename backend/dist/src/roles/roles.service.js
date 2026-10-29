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
exports.RolesService = void 0;
const common_1 = require("@nestjs/common");
const schema_1 = require("../database/schema");
const conditions_1 = require("drizzle-orm/sql/expressions/conditions");
let RolesService = class RolesService {
    db;
    constructor(db) {
        this.db = db;
    }
    async create(createRoleDto) {
        const excistedRole = await this.findByName(createRoleDto.name);
        if (excistedRole) {
            throw new Error('Role already exists');
        }
        const result = await this.db
            .insert(schema_1.roles)
            .values({
            name: createRoleDto.name,
            description: createRoleDto.description,
        })
            .returning();
        return result[0];
    }
    async findAll() {
        const allRoles = await this.db.select().from(schema_1.roles);
        const result = await Promise.all(allRoles.map(async (role) => {
            const perms = await this.db
                .select({ permissionId: schema_1.rolePermissions.permissionId })
                .from(schema_1.rolePermissions)
                .where((0, conditions_1.eq)(schema_1.rolePermissions.roleId, role.id));
            return {
                ...role,
                permissionIds: perms.map(p => p.permissionId),
            };
        }));
        return result;
    }
    async findByName(name) {
        const result = await this.db
            .select()
            .from(schema_1.roles)
            .where((0, conditions_1.eq)(schema_1.roles.name, name))
            .limit(1);
        return result[0];
    }
    findOne(id) {
        return this.db
            .select()
            .from(schema_1.roles)
            .where((0, conditions_1.eq)(schema_1.roles.id, id))
            .limit(1)
            .then((res) => res[0]);
    }
    update(id, updateRoleDto) {
        return this.db
            .update(schema_1.roles)
            .set({
            name: updateRoleDto.name,
            description: updateRoleDto.description,
        })
            .where((0, conditions_1.eq)(schema_1.roles.id, id))
            .returning();
    }
    remove(id) {
        return this.db
            .delete(schema_1.roles)
            .where((0, conditions_1.eq)(schema_1.roles.id, id))
            .returning();
    }
    async findById(id) {
        const result = await this.db
            .select()
            .from(schema_1.roles)
            .where((0, conditions_1.eq)(schema_1.roles.id, id))
            .limit(1);
        return result[0];
    }
};
exports.RolesService = RolesService;
exports.RolesService = RolesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], RolesService);
//# sourceMappingURL=roles.service.js.map