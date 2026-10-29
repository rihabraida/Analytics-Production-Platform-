export interface ReagentDosageDto {
    value: string;
    target: string;
}
export interface ReagentEntryEntity {
    id: string;
    date: string;
    dosages: Record<string, ReagentDosageDto>;
    notes: string;
    createdBy: string | null;
    createdByName: string | null;
    createdAt: string;
    updatedAt: string;
}
