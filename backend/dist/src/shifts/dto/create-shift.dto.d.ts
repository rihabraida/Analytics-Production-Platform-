export declare enum ShiftPeriod {
    DAY = "DAY",
    NIGHT = "NIGHT"
}
export declare class CreateShiftDto {
    date: string;
    period: ShiftPeriod;
    areaId: number;
    startAt: string;
    endAt: string;
    notes?: string;
    instructions?: string;
}
