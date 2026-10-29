"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var ReportsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const drizzle_orm_1 = require("drizzle-orm");
const fs_1 = require("fs");
const path = __importStar(require("path"));
const puppeteer_1 = __importDefault(require("puppeteer"));
const schema_1 = require("../database/schema");
let ReportsService = ReportsService_1 = class ReportsService {
    db;
    config;
    logger = new common_1.Logger(ReportsService_1.name);
    uploadsDir = path.resolve(process.cwd(), 'uploads', 'reports');
    constructor(db, config) {
        this.db = db;
        this.config = config;
        void fs_1.promises.mkdir(this.uploadsDir, { recursive: true });
    }
    mapReport(row) {
        return {
            id: String(row.id),
            title: row.title,
            site: row.site,
            rangeStart: row.rangeStart.toISOString(),
            rangeEnd: row.rangeEnd.toISOString(),
            dayShiftEngineer: row.dayShiftEngineer ?? null,
            nightShiftEngineer: row.nightShiftEngineer ?? null,
            sections: row.sections ?? [],
            filters: row.filters ?? {},
            status: row.status,
            pdfUrl: row.pdfPath ? `/uploads/reports/${path.basename(row.pdfPath)}` : null,
            errorMsg: row.errorMsg ?? null,
            createdByName: row.createdByName ?? null,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        };
    }
    async findAll() {
        const rows = await this.db
            .select({
            report: schema_1.reports,
            user: { firstName: schema_1.users.firstName, lastName: schema_1.users.lastName },
        })
            .from(schema_1.reports)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.reports.createdBy, schema_1.users.id))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.reports.createdAt));
        return rows.map(({ report, user }) => this.mapReport({
            ...report,
            createdByName: user?.firstName ? `${user.firstName} ${user.lastName ?? ''}`.trim() : null,
        }));
    }
    async findOne(id) {
        const [row] = await this.db
            .select({
            report: schema_1.reports,
            user: { firstName: schema_1.users.firstName, lastName: schema_1.users.lastName },
        })
            .from(schema_1.reports)
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.reports.createdBy, schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(schema_1.reports.id, id))
            .limit(1);
        if (!row)
            throw new common_1.NotFoundException(`Report #${id} not found`);
        return this.mapReport({
            ...row.report,
            createdByName: row.user?.firstName ? `${row.user.firstName} ${row.user.lastName ?? ''}`.trim() : null,
        });
    }
    async create(dto, userId) {
        const [row] = await this.db
            .insert(schema_1.reports)
            .values({
            title: dto.title,
            site: dto.site ?? 'BBP',
            rangeStart: new Date(dto.rangeStart),
            rangeEnd: new Date(dto.rangeEnd),
            dayShiftEngineer: dto.dayShiftEngineer ?? null,
            nightShiftEngineer: dto.nightShiftEngineer ?? null,
            sections: dto.sections,
            filters: dto.filters ?? {},
            createdBy: userId ?? null,
            status: 'DRAFT',
        })
            .returning();
        return this.findOne(row.id);
    }
    async remove(id) {
        const r = await this.findOne(id);
        if (r.pdfUrl) {
            const file = path.join(this.uploadsDir, path.basename(r.pdfUrl));
            await fs_1.promises.unlink(file).catch(() => undefined);
        }
        await this.db.delete(schema_1.reports).where((0, drizzle_orm_1.eq)(schema_1.reports.id, id));
    }
    async setStatus(id, status, fields = {}) {
        await this.db
            .update(schema_1.reports)
            .set({ status, updatedAt: new Date(), ...fields })
            .where((0, drizzle_orm_1.eq)(schema_1.reports.id, id));
    }
    async generate(id) {
        const r = await this.findOne(id);
        await this.setStatus(id, 'GENERATING', { errorMsg: null });
        const frontendUrl = this.config.get('FRONTEND_URL') ?? 'http://localhost:3000';
        const printToken = this.config.get('REPORT_PRINT_TOKEN') ?? 'dev-print-token';
        const url = `${frontendUrl}/reports/${id}/print?t=${encodeURIComponent(printToken)}`;
        let browser;
        try {
            browser = await puppeteer_1.default.launch({
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox'],
            });
            const page = await browser.newPage();
            await page.setExtraHTTPHeaders({ 'x-report-print-token': printToken });
            await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
            try {
                await page.waitForSelector('[data-report-ready="true"]', { timeout: 25_000 });
            }
            catch {
                this.logger.warn(`Report #${id}: data-report-ready selector never appeared within 25s — capturing page as-is`);
            }
            const filename = `report-${id}-${Date.now()}.pdf`;
            const pdfPath = path.join(this.uploadsDir, filename);
            await page.pdf({
                path: pdfPath,
                format: 'A4',
                landscape: true,
                printBackground: true,
                preferCSSPageSize: true,
                margin: { top: 0, right: 0, bottom: 0, left: 0 },
            });
            await this.setStatus(id, 'READY', { pdfPath: filename });
            this.logger.log(`Generated PDF for report #${id} → ${filename}`);
            return this.findOne(id);
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`PDF generation failed for report #${id}: ${msg}`);
            await this.setStatus(id, 'FAILED', { errorMsg: msg });
            return this.findOne(id);
        }
        finally {
            await browser?.close().catch(() => undefined);
        }
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = ReportsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object, config_1.ConfigService])
], ReportsService);
//# sourceMappingURL=reports.service.js.map