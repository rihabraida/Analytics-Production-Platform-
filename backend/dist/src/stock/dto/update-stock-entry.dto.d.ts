export declare class UpdateStockEntryDto {
    time?: string;
    readings?: Record<string, {
        type: string;
        totalizer: string;
    }>;
}
