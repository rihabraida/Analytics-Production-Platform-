import type { DrizzleDB } from '../database/drizzle.provider';
export type TimeUsageNode = {
    id: string;
    name: string;
    hours: number;
    color: string;
    parentId: string | null;
    isLeaf: boolean;
    events: {
        area: string;
        equipment: string | null;
        reason: string | null;
        reasonLabel: string | null;
        durationHours: number;
        from: string;
        to: string;
    }[];
    children: TimeUsageNode[];
};
export declare class AnalyticsService {
    private db;
    constructor(db: DrizzleDB);
    private durationHours;
    private round2;
    private periodKey;
    private loadEvents;
    getAnalytics(start: Date, end: Date, groupBy?: 'day' | 'week' | 'month', areaId?: number): Promise<{
        meta: {
            calendarHours: number;
            start: string;
            end: string;
            groupBy: "week" | "day" | "month";
        };
        kpis: {
            mtbf: number | null;
            mttr: number | null;
            availability: number;
            totalDowntimeHours: number;
            failureCount: number;
        };
        timeUsageBreakdown: {
            label: string;
            timeUsage: string;
            hours: number;
            percentage: number;
            events: {
                area: string;
                equipment: string | null;
                reason: string | null;
                durationHours: number;
                from: string;
                to: string;
            }[];
        }[];
        timeSeries: {
            period: string;
            PRODUCTIVE: number;
            PLANNED_DOWNTIME: number;
            UNPLANNED_DOWNTIME: number;
            IDLE: number;
            NO_DEMAND: number;
        }[];
    }>;
    getTimeUsageTree(start: Date, end: Date, areaId?: number): Promise<{
        meta: {
            calendarHours: number;
            start: string;
            end: string;
        };
        tree: TimeUsageNode;
    }>;
    getPareto(start: Date, end: Date, areaId?: number): Promise<{
        totalHours: number;
        items: {
            percentage: number;
            cumulativePercentage: number;
            reason: string;
            label: string;
            hours: number;
            count: number;
        }[];
    }>;
    getEquipmentLeaderboard(start: Date, end: Date, limit?: number, areaId?: number): Promise<{
        items: {
            equipmentId: number;
            equipmentName: string;
            areaName: string;
            downtimeHours: number;
            breakdownCount: number;
            eventCount: number;
            mttr: number | null;
        }[];
    }>;
    getEquipmentHistory(equipmentId: number, start: Date, end: Date): Promise<{
        equipment: {
            id: string;
            name: string;
            areaId: string | null;
            areaName: string | null;
        } | null;
        meta: {
            start: string;
            end: string;
            calendarHours: number;
        };
        kpis: {
            downtimeHours: number;
            breakdownCount: number;
            eventCount: number;
            mttr: number | null;
            mtbf: number | null;
            availability: number;
        };
        reasons: {
            reason: string;
            label: string;
            hours: number;
            count: number;
        }[];
        timeSeries: {
            date: string;
            downtimeHours: number;
            breakdowns: number;
        }[];
        recentEvents: {
            id: number;
            from: string;
            to: string;
            reason: string | null;
            reasonLabel: string | null;
            timeUsage: string | null;
            durationHours: number;
        }[];
    }>;
}
