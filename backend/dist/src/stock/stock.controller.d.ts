import { StockService } from './stock.service';
import { CreateStockEntryDto } from './dto/create-stock-entry.dto';
import { UpdateStockEntryDto } from './dto/update-stock-entry.dto';
export declare class StockController {
    private readonly stockService;
    constructor(stockService: StockService);
    findAll(date?: string): Promise<import("./entities/stock-entry.entity").StockEntryEntity[]>;
    create(dto: CreateStockEntryDto, req: any): Promise<import("./entities/stock-entry.entity").StockEntryEntity>;
    update(id: string, dto: UpdateStockEntryDto): Promise<import("./entities/stock-entry.entity").StockEntryEntity>;
    remove(id: string): Promise<void>;
}
