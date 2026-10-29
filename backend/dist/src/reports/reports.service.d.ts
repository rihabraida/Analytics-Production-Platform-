import { ConfigService } from '@nestjs/config';
import type { DrizzleDB } from '../database/drizzle.provider';
import { CreateReportDto } from './dto/create-report.dto';
import type { ReportEntity } from './entities/report.entity';
export declare class ReportsService {
    private db;
    private readonly config;
    private readonly logger;
    private readonly uploadsDir;
    constructor(db: DrizzleDB, config: ConfigService);
    private mapReport;
    findAll(): Promise<ReportEntity[]>;
    findOne(id: number): Promise<ReportEntity>;
    create(dto: CreateReportDto, userId?: number): Promise<ReportEntity>;
    remove(id: number): Promise<void>;
    private setStatus;
    generate(id: number): Promise<ReportEntity>;
}
