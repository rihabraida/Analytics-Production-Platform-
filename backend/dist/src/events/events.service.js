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
exports.EventsService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../database/schema");
const area_service_1 = require("../area/area.service");
const department_service_1 = require("../department/department.service");
const equipment_service_1 = require("../equipment/equipment.service");
const create_event_dto_1 = require("./dto/create-event.dto");
let EventsService = class EventsService {
    db;
    areaService;
    departmentService;
    equipmentService;
    constructor(db, areaService, departmentService, equipmentService) {
        this.db = db;
        this.areaService = areaService;
        this.departmentService = departmentService;
        this.equipmentService = equipmentService;
    }
    computeDuration(from, to) {
        if (!to)
            return null;
        return Math.round((to.getTime() - from.getTime()) / 60000);
    }
    computeStatus(isFullStop, to) {
        if (to)
            return 'running';
        return isFullStop ? 'stopped' : 'maintenance';
    }
    mapEvent(row) {
        const event = row.events;
        return {
            id: String(event.id),
            areaId: String(event.areaId),
            areaName: row.areas?.name ?? `Area ${event.areaId}`,
            departmentId: event.departmentId !== null ? String(event.departmentId) : null,
            equipmentId: event.equipmentId !== null ? String(event.equipmentId) : null,
            departmentName: row.departments?.name ?? null,
            equipmentName: row.equipment?.name ?? null,
            createdByName: row.users ? `${row.users.firstName} ${row.users.lastName}` : null,
            isFullStop: event.isFullStop,
            reason: event.reason,
            timeUsage: event.timeUsage,
            status: this.computeStatus(event.isFullStop, event.to),
            from: new Date(event.from).toISOString(),
            to: event.to ? new Date(event.to).toISOString() : null,
            durationMinutes: this.computeDuration(event.from, event.to),
            description: event.description ?? '',
            createdAt: new Date(event.createdAt).toISOString(),
            updatedAt: new Date(event.updatedAt).toISOString(),
        };
    }
    async resolveArea(dto) {
        if (dto.areaId !== undefined) {
            const area = await this.areaService.findById(dto.areaId);
            if (!area)
                throw new common_1.NotFoundException(`Area #${dto.areaId} not found`);
            return area;
        }
        if (dto.area) {
            return this.areaService.findByNameOrFail(dto.area);
        }
        throw new common_1.BadRequestException('Either areaId or area must be provided');
    }
    async resolveDepartment(dto) {
        if (dto.departmentId !== undefined) {
            const department = await this.departmentService.findById(dto.departmentId);
            if (!department)
                throw new common_1.NotFoundException(`Department #${dto.departmentId} not found`);
            return department;
        }
        if (dto.department) {
            return this.departmentService.findByNameOrFail(dto.department);
        }
        return null;
    }
    async findAll() {
        const rows = await this.db
            .select()
            .from(schema_1.events)
            .leftJoin(schema_1.areas, (0, drizzle_orm_1.eq)(schema_1.events.areaId, schema_1.areas.id))
            .leftJoin(schema_1.departments, (0, drizzle_orm_1.eq)(schema_1.events.departmentId, schema_1.departments.id))
            .leftJoin(schema_1.equipment, (0, drizzle_orm_1.eq)(schema_1.events.equipmentId, schema_1.equipment.id))
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.events.createdBy, schema_1.users.id))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.events.from));
        return rows.map((row) => this.mapEvent(row));
    }
    async findOne(id) {
        const rows = await this.db
            .select()
            .from(schema_1.events)
            .leftJoin(schema_1.areas, (0, drizzle_orm_1.eq)(schema_1.events.areaId, schema_1.areas.id))
            .leftJoin(schema_1.departments, (0, drizzle_orm_1.eq)(schema_1.events.departmentId, schema_1.departments.id))
            .leftJoin(schema_1.equipment, (0, drizzle_orm_1.eq)(schema_1.events.equipmentId, schema_1.equipment.id))
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.events.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.events.id, id))
            .limit(1);
        if (!rows.length)
            throw new common_1.NotFoundException(`Event #${id} not found`);
        return this.mapEvent(rows[0]);
    }
    async create(dto, currentUser) {
        const area = await this.resolveArea(dto);
        const department = await this.resolveDepartment(dto);
        const equip = dto.equipmentId !== undefined
            ? await this.equipmentService.findById(dto.equipmentId)
            : null;
        if (dto.equipmentId !== undefined && !equip) {
            throw new common_1.NotFoundException(`Equipment #${dto.equipmentId} not found. Register it in asset management first.`);
        }
        const [event] = await this.db
            .insert(schema_1.events)
            .values({
            areaId: area.id,
            departmentId: department?.id ?? null,
            equipmentId: equip?.id ?? null,
            createdBy: currentUser?.id ?? null,
            isFullStop: dto.isFullStop,
            reason: dto.reason,
            timeUsage: dto.timeUsage,
            from: new Date(dto.from),
            to: dto.to ? new Date(dto.to) : null,
            description: dto.description ?? '',
        })
            .returning();
        return this.mapEvent({
            events: event,
            areas: { name: area.name },
            departments: department ? { name: department.name } : null,
            equipment: equip ? { name: equip.name } : null,
            users: currentUser ? { firstName: currentUser.firstName, lastName: currentUser.lastName } : null,
        });
    }
    async update(id, dto) {
        await this.findOne(id);
        const area = dto.areaId !== undefined || dto.area !== undefined
            ? await this.resolveArea(dto)
            : undefined;
        const department = dto.departmentId !== undefined || dto.department !== undefined
            ? await this.resolveDepartment(dto)
            : undefined;
        const equip = dto.equipmentId !== undefined
            ? await this.equipmentService.findById(dto.equipmentId)
            : undefined;
        if (dto.equipmentId !== undefined && !equip) {
            throw new common_1.NotFoundException(`Equipment #${dto.equipmentId} not found. Register it in asset management first.`);
        }
        const [event] = await this.db
            .update(schema_1.events)
            .set({
            ...(area && { areaId: area.id }),
            ...(department !== undefined && { departmentId: department?.id ?? null }),
            ...(equip !== undefined && { equipmentId: equip?.id ?? null }),
            ...(dto.isFullStop !== undefined && { isFullStop: dto.isFullStop }),
            ...(dto.reason && { reason: dto.reason }),
            ...(dto.timeUsage && { timeUsage: dto.timeUsage }),
            ...(dto.from && { from: new Date(dto.from) }),
            ...(dto.to !== undefined && { to: dto.to ? new Date(dto.to) : null }),
            ...(dto.description !== undefined && { description: dto.description }),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.events.id, id))
            .returning();
        const [joined] = await this.db
            .select()
            .from(schema_1.events)
            .leftJoin(schema_1.areas, (0, drizzle_orm_1.eq)(schema_1.events.areaId, schema_1.areas.id))
            .leftJoin(schema_1.departments, (0, drizzle_orm_1.eq)(schema_1.events.departmentId, schema_1.departments.id))
            .leftJoin(schema_1.equipment, (0, drizzle_orm_1.eq)(schema_1.events.equipmentId, schema_1.equipment.id))
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.events.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.events.id, event.id))
            .limit(1);
        if (!joined)
            throw new common_1.NotFoundException(`Event #${id} not found after update`);
        return this.mapEvent(joined);
    }
    async remove(id) {
        await this.findOne(id);
        await this.db.delete(schema_1.events).where((0, drizzle_orm_1.eq)(schema_1.events.id, id));
    }
    getReasonOptions() {
        return Object.values(create_event_dto_1.DowntimeReason);
    }
    getTimeUsageOptions() {
        return Object.values(create_event_dto_1.TimeUsage);
    }
};
exports.EventsService = EventsService;
exports.EventsService = EventsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object, area_service_1.AreaService,
        department_service_1.DepartmentService,
        equipment_service_1.EquipmentService])
], EventsService);
//# sourceMappingURL=events.service.js.map