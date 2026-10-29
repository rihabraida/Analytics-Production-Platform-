"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../database/schema");
const TIME_USAGE_LABELS = {
    PRODUCTIVE: 'Productive Time',
    PLANNED_DOWNTIME: 'Planned Downtime',
    UNPLANNED_DOWNTIME: 'Unplanned Downtime',
    IDLE: 'Idle / Standby',
    NO_DEMAND: 'No Demand',
};
const REASON_LABELS = {
    BREAKDOWN: 'Breakdown',
    PLANNED_MAINTENANCE: 'Planned Maintenance',
    NO_DEMAND: 'No Demand',
    CHANGEOVER: 'Changeover',
    QUALITY_ISSUE: 'Quality Issue',
    WAITING_MATERIAL: 'Waiting Material',
    WAITING_OPERATOR: 'Waiting Operator',
    OTHER: 'Other',
};
let AnalyticsService = class AnalyticsService {
    db;
    constructor(db) {
        this.db = db;
    }
    durationHours(from, to) {
        return (to.getTime() - from.getTime()) / 3_600_000;
    }
    round2(n) {
        return Math.round(n * 100) / 100;
    }
    periodKey(date, groupBy) {
        const iso = date.toISOString();
        if (groupBy === 'day')
            return iso.slice(0, 10);
        if (groupBy === 'month')
            return iso.slice(0, 7);
        const d = new Date(date);
        d.setUTCHours(0, 0, 0, 0);
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
        return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
    }
    async loadEvents(start, end, areaId, equipmentId) {
        const conditions = [(0, drizzle_orm_1.gte)(schema_1.events.from, start), (0, drizzle_orm_1.lte)(schema_1.events.from, end)];
        if (areaId)
            conditions.push((0, drizzle_orm_1.eq)(schema_1.events.areaId, areaId));
        if (equipmentId)
            conditions.push((0, drizzle_orm_1.eq)(schema_1.events.equipmentId, equipmentId));
        return this.db
            .select({
            id: schema_1.events.id,
            from: schema_1.events.from,
            to: schema_1.events.to,
            reason: schema_1.events.reason,
            timeUsage: schema_1.events.timeUsage,
            areaName: schema_1.areas.name,
            equipmentId: schema_1.events.equipmentId,
            equipmentName: schema_1.equipment.name,
        })
            .from(schema_1.events)
            .leftJoin(schema_1.areas, (0, drizzle_orm_1.eq)(schema_1.events.areaId, schema_1.areas.id))
            .leftJoin(schema_1.equipment, (0, drizzle_orm_1.eq)(schema_1.events.equipmentId, schema_1.equipment.id))
            .where((0, drizzle_orm_1.and)(...conditions));
    }
    async getAnalytics(start, end, groupBy = 'day', areaId) {
        const calendarHours = this.round2((end.getTime() - start.getTime()) / 3_600_000);
        const rows = await this.loadEvents(start, end, areaId);
        const completed = rows.filter((r) => r.to !== null);
        const breakdowns = completed.filter(r => r.reason === 'BREAKDOWN');
        const failureCount = breakdowns.length;
        const totalRepairHours = breakdowns.reduce((sum, r) => sum + this.durationHours(r.from, r.to), 0);
        const totalUnplannedHours = completed
            .filter(r => r.timeUsage === 'UNPLANNED_DOWNTIME')
            .reduce((sum, r) => sum + this.durationHours(r.from, r.to), 0);
        const totalDowntimeHours = completed
            .filter(r => r.timeUsage === 'UNPLANNED_DOWNTIME' ||
            r.timeUsage === 'PLANNED_DOWNTIME')
            .reduce((sum, r) => sum + this.durationHours(r.from, r.to), 0);
        const mtbf = failureCount > 0
            ? this.round2((calendarHours - totalUnplannedHours) / failureCount)
            : null;
        const mttr = failureCount > 0 ? this.round2(totalRepairHours / failureCount) : null;
        const availability = this.round2(((calendarHours - totalDowntimeHours) / calendarHours) * 100);
        const tuMap = new Map();
        for (const row of completed) {
            const key = row.timeUsage ?? 'OTHER';
            if (!tuMap.has(key))
                tuMap.set(key, []);
            tuMap.get(key).push(row);
        }
        const timeUsageBreakdown = Array.from(tuMap.entries()).map(([tu, evs]) => {
            const hours = evs.reduce((sum, r) => sum + this.durationHours(r.from, r.to), 0);
            return {
                label: TIME_USAGE_LABELS[tu] ?? tu,
                timeUsage: tu,
                hours: this.round2(hours),
                percentage: this.round2((hours / calendarHours) * 100),
                events: evs.map(r => ({
                    area: r.areaName ?? '',
                    equipment: r.equipmentName ?? null,
                    reason: r.reason ?? null,
                    durationHours: this.round2(this.durationHours(r.from, r.to)),
                    from: r.from.toISOString(),
                    to: r.to.toISOString(),
                })),
            };
        });
        const seriesMap = new Map();
        const emptyPoint = () => ({
            PRODUCTIVE: 0,
            PLANNED_DOWNTIME: 0,
            UNPLANNED_DOWNTIME: 0,
            IDLE: 0,
            NO_DEMAND: 0,
        });
        for (const row of completed) {
            const key = this.periodKey(row.from, groupBy);
            if (!seriesMap.has(key))
                seriesMap.set(key, emptyPoint());
            const point = seriesMap.get(key);
            const tu = row.timeUsage ?? 'IDLE';
            if (tu in point)
                point[tu] += this.durationHours(row.from, row.to);
        }
        const timeSeries = Array.from(seriesMap.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([period, data]) => ({
            period,
            PRODUCTIVE: this.round2(data.PRODUCTIVE),
            PLANNED_DOWNTIME: this.round2(data.PLANNED_DOWNTIME),
            UNPLANNED_DOWNTIME: this.round2(data.UNPLANNED_DOWNTIME),
            IDLE: this.round2(data.IDLE),
            NO_DEMAND: this.round2(data.NO_DEMAND),
        }));
        return {
            meta: {
                calendarHours,
                start: start.toISOString(),
                end: end.toISOString(),
                groupBy,
            },
            kpis: {
                mtbf,
                mttr,
                availability,
                totalDowntimeHours: this.round2(totalDowntimeHours),
                failureCount,
            },
            timeUsageBreakdown,
            timeSeries,
        };
    }
    async getTimeUsageTree(start, end, areaId) {
        const calendarHours = this.round2((end.getTime() - start.getTime()) / 3_600_000);
        const rows = await this.loadEvents(start, end, areaId);
        const completed = rows.filter((r) => r.to !== null);
        const sumHours = (filter) => this.round2(completed
            .filter(filter)
            .reduce((s, r) => s + this.durationHours(r.from, r.to), 0));
        const eventsFor = (filter) => completed.filter(filter).map(r => ({
            area: r.areaName ?? '',
            equipment: r.equipmentName ?? null,
            reason: r.reason ?? null,
            reasonLabel: r.reason ? (REASON_LABELS[r.reason] ?? r.reason) : null,
            durationHours: this.round2(this.durationHours(r.from, r.to)),
            from: r.from.toISOString(),
            to: r.to.toISOString(),
        }));
        const scheduledMaintenance = sumHours(r => r.timeUsage === 'PLANNED_DOWNTIME');
        const unscheduledMaintenance = sumHours(r => r.timeUsage === 'UNPLANNED_DOWNTIME' && r.reason === 'BREAKDOWN');
        const operationalDelays = sumHours(r => r.timeUsage === 'UNPLANNED_DOWNTIME' && r.reason !== 'BREAKDOWN');
        const standby = sumHours(r => r.timeUsage === 'IDLE' || r.timeUsage === 'NO_DEMAND');
        const scheduledAvailable = this.round2(calendarHours - scheduledMaintenance);
        const available = this.round2(scheduledAvailable - unscheduledMaintenance);
        const utilised = this.round2(available - standby);
        const operating = Math.max(0, this.round2(utilised - operationalDelays));
        const node = (id, name, hours, color, parentId, eventFilter, children = []) => ({
            id,
            name,
            hours,
            color,
            parentId,
            isLeaf: children.length === 0,
            events: eventFilter ? eventsFor(eventFilter) : [],
            children,
        });
        const operatingNode = node('operating', 'Operating Time', operating, '#a7f3d0', 'utilised', r => r.timeUsage === 'PRODUCTIVE' ||
            (r.timeUsage !== 'PLANNED_DOWNTIME' &&
                r.timeUsage !== 'UNPLANNED_DOWNTIME' &&
                r.timeUsage !== 'IDLE' &&
                r.timeUsage !== 'NO_DEMAND'));
        const opDelaysNode = node('operational-delays', 'Operational Delays', operationalDelays, '#fef3c7', 'utilised', r => r.timeUsage === 'UNPLANNED_DOWNTIME' && r.reason !== 'BREAKDOWN');
        const utilisedNode = node('utilised', 'Utilised Time', utilised, '#cbd5e1', 'available', null, [operatingNode, opDelaysNode]);
        const standbyNode = node('standby', 'Standby', standby, '#fbcfe8', 'available', r => r.timeUsage === 'IDLE' || r.timeUsage === 'NO_DEMAND');
        const availableNode = node('available', 'Available Time', available, '#e2e8f0', 'scheduled-available', null, [utilisedNode, standbyNode]);
        const unschedMaintNode = node('unscheduled-maintenance', 'Unscheduled Maintenance', unscheduledMaintenance, '#f5d0fe', 'scheduled-available', r => r.timeUsage === 'UNPLANNED_DOWNTIME' && r.reason === 'BREAKDOWN');
        const schedAvailNode = node('scheduled-available', 'Scheduled Available Time', scheduledAvailable, '#eef2ff', 'calendar', null, [availableNode, unschedMaintNode]);
        const schedMaintNode = node('scheduled-maintenance', 'Scheduled Maintenance', scheduledMaintenance, '#a5f3fc', 'calendar', r => r.timeUsage === 'PLANNED_DOWNTIME');
        const root = node('calendar', 'Calendar Time', calendarHours, '#f8fafc', null, null, [schedAvailNode, schedMaintNode]);
        return {
            meta: {
                calendarHours,
                start: start.toISOString(),
                end: end.toISOString(),
            },
            tree: root,
        };
    }
    async getPareto(start, end, areaId) {
        const rows = await this.loadEvents(start, end, areaId);
        const completed = rows.filter((r) => r.to !== null &&
            (r.timeUsage === 'UNPLANNED_DOWNTIME' ||
                r.timeUsage === 'PLANNED_DOWNTIME' ||
                r.timeUsage === 'IDLE'));
        const map = new Map();
        for (const r of completed) {
            const reason = r.reason ?? 'UNKNOWN';
            const cur = map.get(reason) ?? { hours: 0, count: 0 };
            cur.hours += this.durationHours(r.from, r.to);
            cur.count += 1;
            map.set(reason, cur);
        }
        const sorted = Array.from(map.entries())
            .map(([reason, v]) => ({
            reason,
            label: REASON_LABELS[reason] ?? reason,
            hours: this.round2(v.hours),
            count: v.count,
        }))
            .sort((a, b) => b.hours - a.hours);
        const totalHours = sorted.reduce((s, r) => s + r.hours, 0);
        let cumulative = 0;
        const items = sorted.map(r => {
            cumulative += r.hours;
            return {
                ...r,
                percentage: totalHours > 0 ? this.round2((r.hours / totalHours) * 100) : 0,
                cumulativePercentage: totalHours > 0 ? this.round2((cumulative / totalHours) * 100) : 0,
            };
        });
        return { totalHours: this.round2(totalHours), items };
    }
    async getEquipmentLeaderboard(start, end, limit = 10, areaId) {
        const rows = await this.loadEvents(start, end, areaId);
        const completed = rows.filter((r) => r.to !== null);
        const map = new Map();
        for (const r of completed) {
            if (r.equipmentId === null || r.equipmentName === null)
                continue;
            const isDown = r.timeUsage === 'UNPLANNED_DOWNTIME' ||
                r.timeUsage === 'PLANNED_DOWNTIME';
            if (!isDown)
                continue;
            const dur = this.durationHours(r.from, r.to);
            const cur = map.get(r.equipmentId) ?? {
                equipmentId: r.equipmentId,
                equipmentName: r.equipmentName,
                areaName: r.areaName ?? '',
                downtimeHours: 0,
                breakdownHours: 0,
                breakdownCount: 0,
                eventCount: 0,
            };
            cur.downtimeHours += dur;
            cur.eventCount += 1;
            if (r.reason === 'BREAKDOWN') {
                cur.breakdownHours += dur;
                cur.breakdownCount += 1;
            }
            map.set(r.equipmentId, cur);
        }
        const items = Array.from(map.values())
            .map(b => ({
            equipmentId: b.equipmentId,
            equipmentName: b.equipmentName,
            areaName: b.areaName,
            downtimeHours: this.round2(b.downtimeHours),
            breakdownCount: b.breakdownCount,
            eventCount: b.eventCount,
            mttr: b.breakdownCount > 0
                ? this.round2(b.breakdownHours / b.breakdownCount)
                : null,
        }))
            .sort((a, b) => b.downtimeHours - a.downtimeHours)
            .slice(0, limit);
        return { items };
    }
    async getEquipmentHistory(equipmentId, start, end) {
        const calendarHours = this.round2((end.getTime() - start.getTime()) / 3_600_000);
        const [meta] = await this.db
            .select({
            id: schema_1.equipment.id,
            name: schema_1.equipment.name,
            areaId: schema_1.equipment.areaId,
            areaName: schema_1.areas.name,
        })
            .from(schema_1.equipment)
            .leftJoin(schema_1.areas, (0, drizzle_orm_1.eq)(schema_1.equipment.areaId, schema_1.areas.id))
            .where((0, drizzle_orm_1.eq)(schema_1.equipment.id, equipmentId))
            .limit(1);
        const rows = await this.loadEvents(start, end, undefined, equipmentId);
        const completed = rows.filter((r) => r.to !== null);
        const downtime = completed.filter(r => r.timeUsage === 'UNPLANNED_DOWNTIME' || r.timeUsage === 'PLANNED_DOWNTIME');
        const breakdowns = completed.filter(r => r.reason === 'BREAKDOWN');
        const downtimeHours = this.round2(downtime.reduce((s, r) => s + this.durationHours(r.from, r.to), 0));
        const breakdownHours = breakdowns.reduce((s, r) => s + this.durationHours(r.from, r.to), 0);
        const failureCount = breakdowns.length;
        const mttr = failureCount > 0 ? this.round2(breakdownHours / failureCount) : null;
        const unplannedHours = completed
            .filter(r => r.timeUsage === 'UNPLANNED_DOWNTIME')
            .reduce((s, r) => s + this.durationHours(r.from, r.to), 0);
        const mtbf = failureCount > 0
            ? this.round2((calendarHours - unplannedHours) / failureCount)
            : null;
        const availability = this.round2(((calendarHours - downtimeHours) / calendarHours) * 100);
        const reasonMap = new Map();
        for (const r of downtime) {
            const key = r.reason ?? 'OTHER';
            const cur = reasonMap.get(key) ?? { hours: 0, count: 0 };
            cur.hours += this.durationHours(r.from, r.to);
            cur.count += 1;
            reasonMap.set(key, cur);
        }
        const reasons = Array.from(reasonMap.entries())
            .map(([reason, v]) => ({
            reason,
            label: REASON_LABELS[reason] ?? reason,
            hours: this.round2(v.hours),
            count: v.count,
        }))
            .sort((a, b) => b.hours - a.hours);
        const seriesMap = new Map();
        for (const r of downtime) {
            const key = r.from.toISOString().slice(0, 10);
            const cur = seriesMap.get(key) ?? { downtimeHours: 0, breakdowns: 0 };
            cur.downtimeHours += this.durationHours(r.from, r.to);
            if (r.reason === 'BREAKDOWN')
                cur.breakdowns += 1;
            seriesMap.set(key, cur);
        }
        const timeSeries = Array.from(seriesMap.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, v]) => ({
            date,
            downtimeHours: this.round2(v.downtimeHours),
            breakdowns: v.breakdowns,
        }));
        const recentEvents = completed
            .slice()
            .sort((a, b) => b.from.getTime() - a.from.getTime())
            .slice(0, 20)
            .map(r => ({
            id: r.id,
            from: r.from.toISOString(),
            to: r.to.toISOString(),
            reason: r.reason,
            reasonLabel: r.reason ? (REASON_LABELS[r.reason] ?? r.reason) : null,
            timeUsage: r.timeUsage,
            durationHours: this.round2(this.durationHours(r.from, r.to)),
        }));
        return {
            equipment: meta
                ? {
                    id: String(meta.id),
                    name: meta.name,
                    areaId: meta.areaId !== null ? String(meta.areaId) : null,
                    areaName: meta.areaName,
                }
                : null,
            meta: {
                start: start.toISOString(),
                end: end.toISOString(),
                calendarHours,
            },
            kpis: {
                downtimeHours,
                breakdownCount: failureCount,
                eventCount: completed.length,
                mttr,
                mtbf,
                availability,
            },
            reasons,
            timeSeries,
            recentEvents,
        };
    }
};
exports.AnalyticsService = AnalyticsService;
exports.AnalyticsService = AnalyticsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_CONNECTION')),
    __metadata("design:paramtypes", [Object])
], AnalyticsService);
//# sourceMappingURL=analytics.service.js.map