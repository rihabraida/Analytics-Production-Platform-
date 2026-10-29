import type { EventEntity } from '../../events/entities/event.entity';
export interface ShiftEntity {
    id: string;
    date: string;
    period: 'DAY' | 'NIGHT';
    areaId: string;
    areaName: string;
    startAt: string;
    endAt: string;
    notes: string;
    instructions: string;
    createdBy: string;
    createdByName: string | null;
    createdAt: string;
    updatedAt: string;
    eventCount: number;
}
export interface ShiftDetailEntity extends ShiftEntity {
    events: EventEntity[];
}
