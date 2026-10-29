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
exports.StockService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../database/schema");
let StockService = class StockService {
    db;
    constructor(db) {
        this.db = db;
    }
    map(row) {
        const e = row.stock_entries;
        return {
            id: String(e.id),
            date: typeof e.readingDate === 'string' ? e.readingDate : new Date(e.readingDate).toISOString().slice(0, 10),
            time: e.readingTime,
            readings: e.readings,
            createdBy: e.createdBy !== null ? String(e.createdBy) : null,
            createdByName: row.users ? `${row.users.firstName} ${row.users.lastName}` : null,
            createdAt: new Date(e.createdAt).toISOString(),
            updatedAt: new Date(e.updatedAt).toISOString(),
        };
    }
    async findByDate(date) {
        const rows = await this.db
            .select()
            .from(schema_1.stockEntries)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.stockEntries.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.stockEntries.readingDate, date))
            .orderBy(schema_1.stockEntries.readingTime);
        return rows.map((r) => this.map(r));
    }
    async findRecent(limit = 200) {
        const rows = await this.db
            .select()
            .from(schema_1.stockEntries)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.stockEntries.createdBy, schema_1.users.id))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.stockEntries.readingDate), (0, drizzle_orm_1.desc)(schema_1.stockEntries.readingTime))
            .limit(limit);
        return rows.map((r) => this.map(r));
    }
    async create(dto, currentUser) {
        const [row] = await this.db
            .insert(schema_1.stockEntries)
            .values({
            readingDate: dto.date,
            readingTime: dto.time,
            readings: dto.readings,
            createdBy: currentUser?.id ?? null,
        })
            .returning();
        return this.map({
            stock_entries: row,
            users: currentUser ? { firstName: currentUser.firstName, lastName: currentUser.lastName } : null,
        });
    }
    async update(id, dto) {
        const [existing] = await this.db
            .select()
            .from(schema_1.stockEntries)
            .where((0, drizzle_orm_1.eq)(schema_1.stockEntries.id, id))
            .limit(1);
        if (!existing)
            throw new common_1.NotFoundException(`Stock entry #${id} not found`);
        const [updated] = await this.db
            .update(schema_1.stockEntries)
            .set({
            ...(dto.time !== undefined && { readingTime: dto.time }),
            ...(dto.readings !== undefined && { readings: dto.readings }),
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.stockEntries.id, id))
            .returning();
        const [joined] = await this.db
            .select()
            .from(schema_1.stockEntries)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.stockEntries.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.stockEntries.id, updated.id))
            .limit(1);
        return this.map(joined);
    }
    async remove(id) {
        const [row] = await this.db
            .select()
            .from(schema_1.stockEntries)
            .where((0, drizzle_orm_1.eq)(schema_1.stockEntries.id, id))
            .limit(1);
        if (!row)
            throw new common_1.NotFoundException(`Stock entry #${id} not found`);
        await this.db.delete(schema_1.stockEntries).where((0, drizzle_orm_1.eq)(schema_1.stockEntries.id, id));
    }
    async clearDate(date, userId) {
        const where = userId !== undefined
            ? (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.stockEntries.readingDate, date), (0, drizzle_orm_1.eq)(schema_1.stockEntries.createdBy, userId))
            : (0, drizzle_orm_1.eq)(schema_1.stockEntries.readingDate, date);
        const rows = await this.db.delete(schema_1.stockEntries).where(where).returning({ id: schema_1.stockEntries.id });
        return rows.length;
    }
};
exports.StockService = StockService;
exports.StockService = StockService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], StockService);
//# sourceMappingURL=stock.service.js.map