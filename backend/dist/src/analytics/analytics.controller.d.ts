import { AnalyticsService } from './analytics.service';
export declare class AnalyticsController {
    private readonly analyticsService;
    constructor(analyticsService: AnalyticsService);
    private parseWindow;
    getAnalytics(start?: string, end?: string, groupBy?: 'day' | 'week' | 'month', areaId?: string): Promise<{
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
    getTimeUsageTree(start?: string, end?: string, areaId?: string): Promise<{
        meta: {
            calendarHours: number;
            start: string;
            end: string;
        };
        tree: import("./analytics.service").TimeUsageNode;
    }>;
    getPareto(start?: string, end?: string, areaId?: string): Promise<{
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
    getEquipment(start?: string, end?: string, limit?: string, areaId?: string): Promise<{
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
    getEquipmentHistory(id: string, start?: string, end?: string): Promise<{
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
