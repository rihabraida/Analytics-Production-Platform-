export declare class CreateReagentEntryDto {
    date: string;
    dosages: Record<string, {
        value: string;
        target: string;
    }>;
    notes?: string;
}
