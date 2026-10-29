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
exports.DepartmentService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../database/schema");
let DepartmentService = class DepartmentService {
    db;
    constructor(db) {
        this.db = db;
    }
    mapDepartment(dept) {
        return {
            id: String(dept.id),
            name: dept.name,
            createdAt: new Date(dept.createdAt).toISOString(),
            updatedAt: new Date(dept.updatedAt).toISOString(),
        };
    }
    async findAll() {
        const rows = await this.db.select().from(schema_1.departments);
        return rows.map(this.mapDepartment);
    }
    async findOne(id) {
        const [dept] = await this.db
            .select()
            .from(schema_1.departments)
            .where((0, drizzle_orm_1.eq)(schema_1.departments.id, id))
            .limit(1);
        if (!dept)
            throw new common_1.NotFoundException(`Department #${id} not found`);
        return this.mapDepartment(dept);
    }
    async findById(id) {
        const [dept] = await this.db
            .select()
            .from(schema_1.departments)
            .where((0, drizzle_orm_1.eq)(schema_1.departments.id, id))
            .limit(1);
        return dept;
    }
    async findByName(name) {
        const [dept] = await this.db
            .select()
            .from(schema_1.departments)
            .where((0, drizzle_orm_1.ilike)(schema_1.departments.name, name.trim()))
            .limit(1);
        return dept;
    }
    async findByNameOrFail(name) {
        const dept = await this.findByName(name);
        if (!dept)
            throw new common_1.NotFoundException(`Department "${name}" not found. Please create it first.`);
        return dept;
    }
    async create(dto) {
        const existing = await this.findByName(dto.name);
        if (existing)
            throw new common_1.BadRequestException(`Department "${dto.name}" already exists`);
        const [dept] = await this.db
            .insert(schema_1.departments)
            .values({ name: dto.name.trim().toLowerCase() })
            .returning();
        return this.mapDepartment(dept);
    }
    async update(id, dto) {
        await this.findOne(id);
        const [dept] = await this.db
            .update(schema_1.departments)
            .set({ name: dto.name?.trim().toLowerCase() })
            .where((0, drizzle_orm_1.eq)(schema_1.departments.id, id))
            .returning();
        return this.mapDepartment(dept);
    }
    async remove(id) {
        await this.findOne(id);
        await this.db.delete(schema_1.departments).where((0, drizzle_orm_1.eq)(schema_1.departments.id, id));
    }
};
exports.DepartmentService = DepartmentService;
exports.DepartmentService = DepartmentService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], DepartmentService);
//# sourceMappingURL=department.service.js.map