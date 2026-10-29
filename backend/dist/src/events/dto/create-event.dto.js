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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateEventDto = exports.TimeUsage = exports.DowntimeReason = void 0;
const class_validator_1 = require("class-validator");
var DowntimeReason;
(function (DowntimeReason) {
    DowntimeReason["BREAKDOWN"] = "BREAKDOWN";
    DowntimeReason["PLANNED_MAINTENANCE"] = "PLANNED_MAINTENANCE";
    DowntimeReason["NO_DEMAND"] = "NO_DEMAND";
    DowntimeReason["CHANGEOVER"] = "CHANGEOVER";
    DowntimeReason["QUALITY_ISSUE"] = "QUALITY_ISSUE";
    DowntimeReason["WAITING_MATERIAL"] = "WAITING_MATERIAL";
    DowntimeReason["WAITING_OPERATOR"] = "WAITING_OPERATOR";
    DowntimeReason["OTHER"] = "OTHER";
})(DowntimeReason || (exports.DowntimeReason = DowntimeReason = {}));
var TimeUsage;
(function (TimeUsage) {
    TimeUsage["PRODUCTIVE"] = "PRODUCTIVE";
    TimeUsage["PLANNED_DOWNTIME"] = "PLANNED_DOWNTIME";
    TimeUsage["UNPLANNED_DOWNTIME"] = "UNPLANNED_DOWNTIME";
    TimeUsage["IDLE"] = "IDLE";
    TimeUsage["NO_DEMAND"] = "NO_DEMAND";
})(TimeUsage || (exports.TimeUsage = TimeUsage = {}));
class CreateEventDto {
    areaId;
    departmentId;
    equipmentId;
    area;
    department;
    isFullStop;
    reason;
    timeUsage;
    from;
    to;
    description;
}
exports.CreateEventDto = CreateEventDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateEventDto.prototype, "areaId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateEventDto.prototype, "departmentId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateEventDto.prototype, "equipmentId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateEventDto.prototype, "area", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateEventDto.prototype, "department", void 0);
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateEventDto.prototype, "isFullStop", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(DowntimeReason),
    __metadata("design:type", String)
], CreateEventDto.prototype, "reason", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(TimeUsage),
    __metadata("design:type", String)
], CreateEventDto.prototype, "timeUsage", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateEventDto.prototype, "from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateEventDto.prototype, "to", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateEventDto.prototype, "description", void 0);
//# sourceMappingURL=create-event.dto.js.map