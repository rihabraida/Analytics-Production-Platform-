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
exports.ReagentsService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../database/schema");
function normalizeDosages(input) {
    const src = input && typeof input === 'object' ? input : {};
    const out = {};
    for (const key of Object.keys(src)) {
        const d = src[key] ?? {};
        out[key] = {
            value: String(d.value ?? ''),
            target: String(d.target ?? ''),
        };
    }
    return out;
}
let ReagentsService = class ReagentsService {
    db;
    constructor(db) {
        this.db = db;
    }
    map(row) {
        const e = row.reagent_entries;
        return {
            id: String(e.id),
            date: typeof e.readingDate === 'string' ? e.readingDate : new Date(e.readingDate).toISOString().slice(0, 10),
            dosages: normalizeDosages(e.dosages),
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
            .from(schema_1.reagentEntries)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.reagentEntries.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.reagentEntries.readingDate, date))
            .limit(1);
        if (rows.length === 0)
            return null;
        return this.map(rows[0]);
    }
    async findRecent(limit = 60) {
        const rows = await this.db
            .select()
            .from(schema_1.reagentEntries)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.reagentEntries.createdBy, schema_1.users.id))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.reagentEntries.readingDate))
            .limit(limit);
        return rows.map((r) => this.map(r));
    }
    async create(dto, currentUser) {
        const existing = await this.findByDate(dto.date);
        if (existing) {
            throw new common_1.ConflictException(`Reagent entry for ${dto.date} already exists — use PATCH /api/reagent-entries/${existing.id}`);
        }
        const [row] = await this.db
            .insert(schema_1.reagentEntries)
            .values({
            readingDate: dto.date,
            dosages: normalizeDosages(dto.dosages),
            notes: dto.notes ?? '',
            createdBy: currentUser?.id ?? null,
        })
            .returning();
        return this.map({
            reagent_entries: row,
            users: currentUser ? { firstName: currentUser.firstName, lastName: currentUser.lastName } : null,
        });
    }
    async update(id, dto) {
        const [existing] = await this.db
            .select()
            .from(schema_1.reagentEntries)
            .where((0, drizzle_orm_1.eq)(schema_1.reagentEntries.id, id))
            .limit(1);
        if (!existing)
            throw new common_1.NotFoundException(`Reagent entry #${id} not found`);
        await this.db
            .update(schema_1.reagentEntries)
            .set({
            ...(dto.dosages !== undefined && { dosages: normalizeDosages(dto.dosages) }),
            ...(dto.notes !== undefined && { notes: dto.notes }),
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.reagentEntries.id, id));
        const [joined] = await this.db
            .select()
            .from(schema_1.reagentEntries)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.reagentEntries.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.reagentEntries.id, id))
            .limit(1);
        return this.map(joined);
    }
    async remove(id) {
        const [row] = await this.db
            .select()
            .from(schema_1.reagentEntries)
            .where((0, drizzle_orm_1.eq)(schema_1.reagentEntries.id, id))
            .limit(1);
        if (!row)
            throw new common_1.NotFoundException(`Reagent entry #${id} not found`);
        await this.db.delete(schema_1.reagentEntries).where((0, drizzle_orm_1.eq)(schema_1.reagentEntries.id, id));
    }
    async upsertByDate(dto, currentUser) {
        const existing = await this.findByDate(dto.date);
        if (existing) {
            return this.update(Number(existing.id), {
                dosages: dto.dosages,
                notes: dto.notes,
            });
        }
        return this.create(dto, currentUser);
    }
};
exports.ReagentsService = ReagentsService;
exports.ReagentsService = ReagentsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], ReagentsService);
//# sourceMappingURL=reagents.service.js.map