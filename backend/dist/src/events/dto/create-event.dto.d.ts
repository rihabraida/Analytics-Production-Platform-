export declare enum DowntimeReason {
    BREAKDOWN = "BREAKDOWN",
    PLANNED_MAINTENANCE = "PLANNED_MAINTENANCE",
    NO_DEMAND = "NO_DEMAND",
    CHANGEOVER = "CHANGEOVER",
    QUALITY_ISSUE = "QUALITY_ISSUE",
    WAITING_MATERIAL = "WAITING_MATERIAL",
    WAITING_OPERATOR = "WAITING_OPERATOR",
    OTHER = "OTHER"
}
export declare enum TimeUsage {
    PRODUCTIVE = "PRODUCTIVE",
    PLANNED_DOWNTIME = "PLANNED_DOWNTIME",
    UNPLANNED_DOWNTIME = "UNPLANNED_DOWNTIME",
    IDLE = "IDLE",
    NO_DEMAND = "NO_DEMAND"
}
export declare class CreateEventDto {
    areaId?: number;
    departmentId?: number;
    equipmentId?: number;
    area?: string;
    department?: string;
    isFullStop: boolean;
    reason: DowntimeReason;
    timeUsage: TimeUsage;
    from: string;
    to?: string;
    description?: string;
}
