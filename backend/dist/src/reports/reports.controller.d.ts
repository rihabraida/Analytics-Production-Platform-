import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    findAll(): Promise<import("./entities/report.entity").ReportEntity[]>;
    findOne(id: string): Promise<import("./entities/report.entity").ReportEntity>;
    create(dto: CreateReportDto, req: any): Promise<import("./entities/report.entity").ReportEntity>;
    generate(id: string): Promise<import("./entities/report.entity").ReportEntity>;
    remove(id: string): Promise<void>;
}
