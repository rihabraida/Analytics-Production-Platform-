export declare class CreateStockEntryDto {
    date: string;
    time: string;
    readings: Record<string, {
        type: string;
        totalizer: string;
    }>;
}
