import { DowntimeReason, TimeUsage } from './create-event.dto';
export declare class UpdateEventDto {
    areaId?: number;
    departmentId?: number;
    area?: string;
    department?: string;
    equipmentId?: number;
    isFullStop?: boolean;
    reason?: DowntimeReason;
    timeUsage?: TimeUsage;
    from?: string;
    to?: string;
    description?: string;
}
