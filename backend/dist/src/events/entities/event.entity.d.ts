import { DowntimeReason, TimeUsage } from '../dto/create-event.dto';
export type EventStatus = 'running' | 'stopped' | 'maintenance' | 'inprogress';
export interface EventEntity {
    id: string;
    areaId: string;
    areaName: string;
    departmentId: string | null;
    equipmentId: string | null;
    departmentName: string | null;
    equipmentName: string | null;
    createdByName: string | null;
    isFullStop: boolean;
    reason: DowntimeReason | null;
    timeUsage: TimeUsage | null;
    status: EventStatus;
    from: string;
    to: string | null;
    durationMinutes: number | null;
    description: string;
    createdAt: string;
    updatedAt: string;
}
