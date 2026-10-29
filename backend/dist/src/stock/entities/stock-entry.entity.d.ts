export interface StockEntryEntity {
    id: string;
    date: string;
    time: string;
    readings: Record<string, {
        type: string;
        totalizer: string;
    }>;
    createdBy: string | null;
    createdByName: string | null;
    createdAt: string;
    updatedAt: string;
}
