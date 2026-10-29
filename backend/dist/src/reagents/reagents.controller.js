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
exports.ReagentsController = void 0;
const common_1 = require("@nestjs/common");
const passport_1 = require("@nestjs/passport");
const reagents_service_1 = require("./reagents.service");
const create_reagent_entry_dto_1 = require("./dto/create-reagent-entry.dto");
const update_reagent_entry_dto_1 = require("./dto/update-reagent-entry.dto");
let ReagentsController = class ReagentsController {
    reagentsService;
    constructor(reagentsService) {
        this.reagentsService = reagentsService;
    }
    findAll(date) {
        if (date)
            return this.reagentsService.findByDate(date);
        return this.reagentsService.findRecent();
    }
    create(dto, req) {
        return this.reagentsService.create(dto, req.user);
    }
    upsert(dto, req) {
        return this.reagentsService.upsertByDate(dto, req.user);
    }
    update(id, dto) {
        return this.reagentsService.update(+id, dto);
    }
    remove(id) {
        return this.reagentsService.remove(+id);
    }
};
exports.ReagentsController = ReagentsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('date')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ReagentsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Post)(),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_reagent_entry_dto_1.CreateReagentEntryDto, Object]),
    __metadata("design:returntype", void 0)
], ReagentsController.prototype, "create", null);
__decorate([
    (0, common_1.Put)(),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_reagent_entry_dto_1.CreateReagentEntryDto, Object]),
    __metadata("design:returntype", void 0)
], ReagentsController.prototype, "upsert", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_reagent_entry_dto_1.UpdateReagentEntryDto]),
    __metadata("design:returntype", void 0)
], ReagentsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    (0, common_1.HttpCode)(204),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ReagentsController.prototype, "remove", null);
exports.ReagentsController = ReagentsController = __decorate([
    (0, common_1.Controller)('reagent-entries'),
    __metadata("design:paramtypes", [reagents_service_1.ReagentsService])
], ReagentsController);
//# sourceMappingURL=reagents.controller.js.map