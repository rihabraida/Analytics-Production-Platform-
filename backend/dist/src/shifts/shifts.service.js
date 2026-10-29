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
exports.ShiftsService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../database/schema");
const events_service_1 = require("../events/events.service");
let ShiftsService = class ShiftsService {
    db;
    eventsService;
    constructor(db, eventsService) {
        this.db = db;
        this.eventsService = eventsService;
    }
    async countEvents(start, end, areaId) {
        const [row] = await this.db
            .select({ value: (0, drizzle_orm_1.count)() })
            .from(schema_1.events)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.events.areaId, areaId), (0, drizzle_orm_1.gte)(schema_1.events.from, start), (0, drizzle_orm_1.lte)(schema_1.events.from, end)));
        return Number(row?.value ?? 0);
    }
    map(row, eventCount) {
        const s = row.shift_logs;
        return {
            id: String(s.id),
            date: typeof s.shiftDate === 'string' ? s.shiftDate : new Date(s.shiftDate).toISOString().slice(0, 10),
            period: s.period,
            areaId: String(s.areaId),
            areaName: row.areas?.name ?? `Area ${s.areaId}`,
            startAt: new Date(s.startAt).toISOString(),
            endAt: new Date(s.endAt).toISOString(),
            notes: s.notes ?? '',
            instructions: s.instructions ?? '',
            createdBy: String(s.createdBy),
            createdByName: row.users ? `${row.users.firstName} ${row.users.lastName}` : null,
            createdAt: new Date(s.createdAt).toISOString(),
            updatedAt: new Date(s.updatedAt).toISOString(),
            eventCount,
        };
    }
    async findAll() {
        const rows = await this.db
            .select()
            .from(schema_1.shiftLogs)
            .leftJoin(schema_1.areas, (0, drizzle_orm_1.eq)(schema_1.shiftLogs.areaId, schema_1.areas.id))
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.shiftLogs.createdBy, schema_1.users.id))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.shiftLogs.startAt));
        const out = [];
        for (const r of rows) {
            const row = r;
            const eventCount = await this.countEvents(row.shift_logs.startAt, row.shift_logs.endAt, row.shift_logs.areaId);
            out.push(this.map(row, eventCount));
        }
        return out;
    }
    async findOne(id) {
        const [row] = await this.db
            .select()
            .from(schema_1.shiftLogs)
            .leftJoin(schema_1.areas, (0, drizzle_orm_1.eq)(schema_1.shiftLogs.areaId, schema_1.areas.id))
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.shiftLogs.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.shiftLogs.id, id))
            .limit(1);
        if (!row)
            throw new common_1.NotFoundException(`Shift #${id} not found`);
        const j = row;
        const start = j.shift_logs.startAt;
        const end = j.shift_logs.endAt;
        const areaId = j.shift_logs.areaId;
        const all = await this.eventsService.findAll();
        const inWindow = all.filter((e) => {
            const t = new Date(e.from).getTime();
            return e.areaId === String(areaId) && t >= start.getTime() && t <= end.getTime();
        });
        return {
            ...this.map(j, inWindow.length),
            events: inWindow,
        };
    }
    async create(dto, currentUser) {
        const [row] = await this.db
            .insert(schema_1.shiftLogs)
            .values({
            shiftDate: dto.date,
            period: dto.period,
            areaId: dto.areaId,
            startAt: new Date(dto.startAt),
            endAt: new Date(dto.endAt),
            notes: dto.notes ?? '',
            instructions: dto.instructions ?? '',
            createdBy: currentUser.id,
        })
            .returning();
        const [joined] = await this.db
            .select()
            .from(schema_1.shiftLogs)
            .leftJoin(schema_1.areas, (0, drizzle_orm_1.eq)(schema_1.shiftLogs.areaId, schema_1.areas.id))
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.shiftLogs.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.shiftLogs.id, row.id))
            .limit(1);
        const j = joined;
        const eventCount = await this.countEvents(j.shift_logs.startAt, j.shift_logs.endAt, j.shift_logs.areaId);
        return this.map(j, eventCount);
    }
    async update(id, dto) {
        const [existing] = await this.db.select().from(schema_1.shiftLogs).where((0, drizzle_orm_1.eq)(schema_1.shiftLogs.id, id)).limit(1);
        if (!existing)
            throw new common_1.NotFoundException(`Shift #${id} not found`);
        await this.db
            .update(schema_1.shiftLogs)
            .set({
            ...(dto.date !== undefined && { shiftDate: dto.date }),
            ...(dto.period !== undefined && { period: dto.period }),
            ...(dto.areaId !== undefined && { areaId: dto.areaId }),
            ...(dto.startAt !== undefined && { startAt: new Date(dto.startAt) }),
            ...(dto.endAt !== undefined && { endAt: new Date(dto.endAt) }),
            ...(dto.notes !== undefined && { notes: dto.notes }),
            ...(dto.instructions !== undefined && { instructions: dto.instructions }),
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.shiftLogs.id, id));
        const [joined] = await this.db
            .select()
            .from(schema_1.shiftLogs)
            .leftJoin(schema_1.areas, (0, drizzle_orm_1.eq)(schema_1.shiftLogs.areaId, schema_1.areas.id))
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.shiftLogs.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.shiftLogs.id, id))
            .limit(1);
        const j = joined;
        const eventCount = await this.countEvents(j.shift_logs.startAt, j.shift_logs.endAt, j.shift_logs.areaId);
        return this.map(j, eventCount);
    }
    async remove(id) {
        const [row] = await this.db.select().from(schema_1.shiftLogs).where((0, drizzle_orm_1.eq)(schema_1.shiftLogs.id, id)).limit(1);
        if (!row)
            throw new common_1.NotFoundException(`Shift #${id} not found`);
        await this.db.delete(schema_1.shiftLogs).where((0, drizzle_orm_1.eq)(schema_1.shiftLogs.id, id));
    }
};
exports.ShiftsService = ShiftsService;
exports.ShiftsService = ShiftsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object, events_service_1.EventsService])
], ShiftsService);
//# sourceMappingURL=shifts.service.js.map