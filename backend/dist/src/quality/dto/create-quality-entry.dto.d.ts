export declare class CreateQualityEntryDto {
    date: string;
    rawFeed: Record<string, string>;
    finalProduct: Record<string, string>;
    expectedFinal: Record<string, string>;
    gainBpl?: string;
    notes?: string;
}
