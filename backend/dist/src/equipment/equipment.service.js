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
exports.EquipmentService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../database/schema");
let EquipmentService = class EquipmentService {
    db;
    constructor(db) {
        this.db = db;
    }
    mapEquipment(eq_) {
        return {
            id: String(eq_.id),
            name: eq_.name,
            areaId: String(eq_.areaId),
            createdAt: new Date(eq_.createdAt).toISOString(),
            updatedAt: new Date(eq_.updatedAt).toISOString(),
        };
    }
    async findAll() {
        const rows = await this.db.select().from(schema_1.equipment);
        return rows.map(this.mapEquipment);
    }
    async findByArea(areaId) {
        const rows = await this.db
            .select()
            .from(schema_1.equipment)
            .where((0, drizzle_orm_1.eq)(schema_1.equipment.areaId, areaId));
        return rows.map(this.mapEquipment);
    }
    async findOne(id) {
        const [eq_] = await this.db
            .select()
            .from(schema_1.equipment)
            .where((0, drizzle_orm_1.eq)(schema_1.equipment.id, id))
            .limit(1);
        if (!eq_)
            throw new common_1.NotFoundException(`Equipment #${id} not found`);
        return this.mapEquipment(eq_);
    }
    async findById(id) {
        const [eq_] = await this.db
            .select()
            .from(schema_1.equipment)
            .where((0, drizzle_orm_1.eq)(schema_1.equipment.id, id))
            .limit(1);
        return eq_;
    }
    async findByNameAndArea(name, areaId) {
        const [eq_] = await this.db
            .select()
            .from(schema_1.equipment)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.ilike)(schema_1.equipment.name, name.trim()), (0, drizzle_orm_1.eq)(schema_1.equipment.areaId, areaId)))
            .limit(1);
        return eq_;
    }
    async findByNameAndAreaOrFail(name, areaId) {
        const eq_ = await this.findByNameAndArea(name, areaId);
        if (!eq_) {
            throw new common_1.NotFoundException(`Equipment "${name}" not found in this area. Register it in asset management first.`);
        }
        return eq_;
    }
    async create(dto) {
        const existing = await this.findByNameAndArea(dto.name, dto.areaId);
        if (existing)
            throw new common_1.BadRequestException(`Equipment "${dto.name}" already exists in this area`);
        const [eq_] = await this.db
            .insert(schema_1.equipment)
            .values({ name: dto.name.trim().toLowerCase(), areaId: dto.areaId })
            .returning();
        return this.mapEquipment(eq_);
    }
    async update(id, dto) {
        await this.findOne(id);
        const [eq_] = await this.db
            .update(schema_1.equipment)
            .set({
            ...(dto.name && { name: dto.name.trim().toLowerCase() }),
            ...(dto.areaId && { areaId: dto.areaId }),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.equipment.id, id))
            .returning();
        return this.mapEquipment(eq_);
    }
    async remove(id) {
        await this.findOne(id);
        await this.db.delete(schema_1.equipment).where((0, drizzle_orm_1.eq)(schema_1.equipment.id, id));
    }
};
exports.EquipmentService = EquipmentService;
exports.EquipmentService = EquipmentService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], EquipmentService);
//# sourceMappingURL=equipment.service.js.map