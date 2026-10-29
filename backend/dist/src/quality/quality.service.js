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
exports.EMPTY_ROW = exports.QualityService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../database/schema");
const EMPTY_ROW = { bpl: '', co2: '', sio2: '', mgo: '', cd: '', h2o: '' };
exports.EMPTY_ROW = EMPTY_ROW;
function normalizeRow(input) {
    const r = input ?? {};
    return {
        bpl: String(r.bpl ?? ''),
        co2: String(r.co2 ?? ''),
        sio2: String(r.sio2 ?? ''),
        mgo: String(r.mgo ?? ''),
        cd: String(r.cd ?? ''),
        h2o: String(r.h2o ?? ''),
    };
}
let QualityService = class QualityService {
    db;
    constructor(db) {
        this.db = db;
    }
    map(row) {
        const e = row.quality_entries;
        return {
            id: String(e.id),
            date: typeof e.readingDate === 'string' ? e.readingDate : new Date(e.readingDate).toISOString().slice(0, 10),
            rawFeed: normalizeRow(e.rawFeed),
            finalProduct: normalizeRow(e.finalProduct),
            expectedFinal: normalizeRow(e.expectedFinal),
            gainBpl: e.gainBpl ?? '',
            notes: e.notes ?? '',
            createdBy: e.createdBy !== null ? String(e.createdBy) : null,
            createdByName: row.users ? `${row.users.firstName} ${row.users.lastName}` : null,
            createdAt: new Date(e.createdAt).toISOString(),
            updatedAt: new Date(e.updatedAt).toISOString(),
        };
    }
    async findByDate(date) {
        const rows = await this.db
            .select()
            .from(schema_1.qualityEntries)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.qualityEntries.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.qualityEntries.readingDate, date))
            .limit(1);
        if (rows.length === 0)
            return null;
        return this.map(rows[0]);
    }
    async findRecent(limit = 60) {
        const rows = await this.db
            .select()
            .from(schema_1.qualityEntries)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.qualityEntries.createdBy, schema_1.users.id))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.qualityEntries.readingDate))
            .limit(limit);
        return rows.map((r) => this.map(r));
    }
    async create(dto, currentUser) {
        const existing = await this.findByDate(dto.date);
        if (existing) {
            throw new common_1.ConflictException(`Quality entry for ${dto.date} already exists — use PATCH /api/quality-entries/${existing.id}`);
        }
        const [row] = await this.db
            .insert(schema_1.qualityEntries)
            .values({
            readingDate: dto.date,
            rawFeed: normalizeRow(dto.rawFeed),
            finalProduct: normalizeRow(dto.finalProduct),
            expectedFinal: normalizeRow(dto.expectedFinal),
            gainBpl: dto.gainBpl ?? '',
            notes: dto.notes ?? '',
            createdBy: currentUser?.id ?? null,
        })
            .returning();
        return this.map({
            quality_entries: row,
            users: currentUser ? { firstName: currentUser.firstName, lastName: currentUser.lastName } : null,
        });
    }
    async update(id, dto) {
        const [existing] = await this.db
            .select()
            .from(schema_1.qualityEntries)
            .where((0, drizzle_orm_1.eq)(schema_1.qualityEntries.id, id))
            .limit(1);
        if (!existing)
            throw new common_1.NotFoundException(`Quality entry #${id} not found`);
        await this.db
            .update(schema_1.qualityEntries)
            .set({
            ...(dto.rawFeed !== undefined && { rawFeed: normalizeRow(dto.rawFeed) }),
            ...(dto.finalProduct !== undefined && { finalProduct: normalizeRow(dto.finalProduct) }),
            ...(dto.expectedFinal !== undefined && { expectedFinal: normalizeRow(dto.expectedFinal) }),
            ...(dto.gainBpl !== undefined && { gainBpl: dto.gainBpl }),
            ...(dto.notes !== undefined && { notes: dto.notes }),
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.qualityEntries.id, id));
        const [joined] = await this.db
            .select()
            .from(schema_1.qualityEntries)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.qualityEntries.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.qualityEntries.id, id))
            .limit(1);
        return this.map(joined);
    }
    async remove(id) {
        const [row] = await this.db
            .select()
            .from(schema_1.qualityEntries)
            .where((0, drizzle_orm_1.eq)(schema_1.qualityEntries.id, id))
            .limit(1);
        if (!row)
            throw new common_1.NotFoundException(`Quality entry #${id} not found`);
        await this.db.delete(schema_1.qualityEntries).where((0, drizzle_orm_1.eq)(schema_1.qualityEntries.id, id));
    }
    async upsertByDate(dto, currentUser) {
        const existing = await this.findByDate(dto.date);
        if (existing) {
            return this.update(Number(existing.id), {
                rawFeed: dto.rawFeed,
                finalProduct: dto.finalProduct,
                expectedFinal: dto.expectedFinal,
                gainBpl: dto.gainBpl,
                notes: dto.notes,
            });
        }
        return this.create(dto, currentUser);
    }
};
exports.QualityService = QualityService;
exports.QualityService = QualityService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], QualityService);
//# sourceMappingURL=quality.service.js.map