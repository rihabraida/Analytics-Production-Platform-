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
exports.AnalyticsController = void 0;
const common_1 = require("@nestjs/common");
const analytics_service_1 = require("./analytics.service");
let AnalyticsController = class AnalyticsController {
    analyticsService;
    constructor(analyticsService) {
        this.analyticsService = analyticsService;
    }
    parseWindow(start, end) {
        const now = new Date();
        const windowEnd = end ? new Date(end) : now;
        const windowStart = start
            ? new Date(start)
            : new Date(now.getTime() - 7 * 24 * 3_600_000);
        return { windowStart, windowEnd };
    }
    getAnalytics(start, end, groupBy, areaId) {
        const { windowStart, windowEnd } = this.parseWindow(start, end);
        return this.analyticsService.getAnalytics(windowStart, windowEnd, groupBy ?? 'day', areaId ? Number(areaId) : undefined);
    }
    getTimeUsageTree(start, end, areaId) {
        const { windowStart, windowEnd } = this.parseWindow(start, end);
        return this.analyticsService.getTimeUsageTree(windowStart, windowEnd, areaId ? Number(areaId) : undefined);
    }
    getPareto(start, end, areaId) {
        const { windowStart, windowEnd } = this.parseWindow(start, end);
        return this.analyticsService.getPareto(windowStart, windowEnd, areaId ? Number(areaId) : undefined);
    }
    getEquipment(start, end, limit, areaId) {
        const { windowStart, windowEnd } = this.parseWindow(start, end);
        return this.analyticsService.getEquipmentLeaderboard(windowStart, windowEnd, limit ? Number(limit) : 10, areaId ? Number(areaId) : undefined);
    }
    getEquipmentHistory(id, start, end) {
        const { windowStart, windowEnd } = this.parseWindow(start, end);
        return this.analyticsService.getEquipmentHistory(Number(id), windowStart, windowEnd);
    }
};
exports.AnalyticsController = AnalyticsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('start')),
    __param(1, (0, common_1.Query)('end')),
    __param(2, (0, common_1.Query)('groupBy')),
    __param(3, (0, common_1.Query)('areaId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getAnalytics", null);
__decorate([
    (0, common_1.Get)('time-usage-tree'),
    __param(0, (0, common_1.Query)('start')),
    __param(1, (0, common_1.Query)('end')),
    __param(2, (0, common_1.Query)('areaId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getTimeUsageTree", null);
__decorate([
    (0, common_1.Get)('pareto'),
    __param(0, (0, common_1.Query)('start')),
    __param(1, (0, common_1.Query)('end')),
    __param(2, (0, common_1.Query)('areaId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getPareto", null);
__decorate([
    (0, common_1.Get)('equipment'),
    __param(0, (0, common_1.Query)('start')),
    __param(1, (0, common_1.Query)('end')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Query)('areaId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getEquipment", null);
__decorate([
    (0, common_1.Get)('equipment/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('start')),
    __param(2, (0, common_1.Query)('end')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getEquipmentHistory", null);
exports.AnalyticsController = AnalyticsController = __decorate([
    (0, common_1.Controller)('analytics'),
    __metadata("design:paramtypes", [analytics_service_1.AnalyticsService])
], AnalyticsController);
//# sourceMappingURL=analytics.controller.js.map