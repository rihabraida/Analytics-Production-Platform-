import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { desc, eq } from 'drizzle-orm';
import { promises as fs } from 'fs';
import * as path from 'path';
import puppeteer, { type Browser } from 'puppeteer';

import type { DrizzleDB } from '../database/drizzle.provider';
import { reports, users, type Report } from '../database/schema';
import { CreateReportDto } from './dto/create-report.dto';
import type { ReportEntity, ReportStatus } from './entities/report.entity';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);
  private readonly uploadsDir = path.resolve(process.cwd(), 'uploads', 'reports');

  constructor(
    @Inject('DATABASE_CONNECTION') private db: DrizzleDB,
    private readonly config: ConfigService,
  ) {
    void fs.mkdir(this.uploadsDir, { recursive: true });
  }

  // ── Mapping ──────────────────────────────────────────────────────────────

  private mapReport(row: Report & { createdByName?: string | null }): ReportEntity {
    return {
      id:                 String(row.id),
      title:              row.title,
      site:               row.site,
      rangeStart:         row.rangeStart.toISOString(),
      rangeEnd:           row.rangeEnd.toISOString(),
      dayShiftEngineer:   row.dayShiftEngineer ?? null,
      nightShiftEngineer: row.nightShiftEngineer ?? null,
      sections:           (row.sections as ReportEntity['sections']) ?? [],
      filters:            (row.filters  as ReportEntity['filters'])  ?? {},
      status:             row.status as ReportStatus,
      pdfUrl:             row.pdfPath ? `/uploads/reports/${path.basename(row.pdfPath)}` : null,
      errorMsg:           row.errorMsg ?? null,
      createdByName:      row.createdByName ?? null,
      createdAt:          row.createdAt.toISOString(),
      updatedAt:          row.updatedAt.toISOString(),
    };
  }

  // ── CRUD ─────────────────────────────────────────────────────────────────

  async findAll(): Promise<ReportEntity[]> {
    const rows = await this.db
      .select({
        report: reports,
        user:   { firstName: users.firstName, lastName: users.lastName },
      })
      .from(reports)
      .leftJoin(users, eq(reports.createdBy, users.id))
      .orderBy(desc(reports.createdAt));

    return rows.map(({ report, user }) =>
      this.mapReport({
        ...report,
        createdByName: user?.firstName ? `${user.firstName} ${user.lastName ?? ''}`.trim() : null,
      }),
    );
  }

  async findOne(id: number): Promise<ReportEntity> {
    const [row] = await this.db
      .select({
        report: reports,
        user:   { firstName: users.firstName, lastName: users.lastName },
      })
      .from(reports)
      .leftJoin(users, eq(reports.createdBy, users.id))
      .where(eq(reports.id, id))
      .limit(1);

    if (!row) throw new NotFoundException(`Report #${id} not found`);
    return this.mapReport({
      ...row.report,
      createdByName: row.user?.firstName ? `${row.user.firstName} ${row.user.lastName ?? ''}`.trim() : null,
    });
  }

  async create(dto: CreateReportDto, userId?: number): Promise<ReportEntity> {
    const [row] = await this.db
      .insert(reports)
      .values({
        title:              dto.title,
        site:               dto.site ?? 'BBP',
        rangeStart:         new Date(dto.rangeStart),
        rangeEnd:           new Date(dto.rangeEnd),
        dayShiftEngineer:   dto.dayShiftEngineer ?? null,
        nightShiftEngineer: dto.nightShiftEngineer ?? null,
        sections:           dto.sections,
        filters:            dto.filters ?? {},
        createdBy:          userId ?? null,
        status:             'DRAFT',
      })
      .returning();

    return this.findOne(row.id);
  }

  async remove(id: number): Promise<void> {
    const r = await this.findOne(id);
    if (r.pdfUrl) {
      const file = path.join(this.uploadsDir, path.basename(r.pdfUrl));
      await fs.unlink(file).catch(() => undefined);
    }
    await this.db.delete(reports).where(eq(reports.id, id));
  }

  // ── PDF generation (Puppeteer) ───────────────────────────────────────────

  private async setStatus(id: number, status: ReportStatus, fields: Partial<{ pdfPath: string | null; errorMsg: string | null }> = {}) {
    await this.db
      .update(reports)
      .set({ status, updatedAt: new Date(), ...fields })
      .where(eq(reports.id, id));
  }

 
  async generate(id: number): Promise<ReportEntity> {
    const r = await this.findOne(id);
    await this.setStatus(id, 'GENERATING', { errorMsg: null });

    const frontendUrl = this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
    const printToken  = this.config.get<string>('REPORT_PRINT_TOKEN') ?? 'dev-print-token';
    const url         = `${frontendUrl}/reports/${id}/print?t=${encodeURIComponent(printToken)}`;

    let browser: Browser | undefined;
    try {
      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();

      await page.setExtraHTTPHeaders({ 'x-report-print-token': printToken });

     
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });

      try {
        await page.waitForSelector('[data-report-ready="true"]', { timeout: 25_000 });
      } catch {
        this.logger.warn(`Report #${id}: data-report-ready selector never appeared within 25s — capturing page as-is`);
      }

      const filename = `report-${id}-${Date.now()}.pdf`;
      const pdfPath  = path.join(this.uploadsDir, filename);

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
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`PDF generation failed for report #${id}: ${msg}`);
      await this.setStatus(id, 'FAILED', { errorMsg: msg });
      // Re-fetch so the caller sees status=FAILED + the error message
      return this.findOne(id);
    } finally {
      await browser?.close().catch(() => undefined);
    }
  }

 
}
