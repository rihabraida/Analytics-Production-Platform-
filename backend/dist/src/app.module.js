"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const database_module_1 = require("./database/database.module");
const auth_module_1 = require("./auth/auth.module");
const users_module_1 = require("./users/users.module");
const roles_module_1 = require("./roles/roles.module");
const permissions_module_1 = require("./permissions/permissions.module");
const refresh_token_module_1 = require("./refresh-token/refresh-token.module");
const area_module_1 = require("./area/area.module");
const department_module_1 = require("./department/department.module");
const equipment_module_1 = require("./equipment/equipment.module");
const events_module_1 = require("./events/events.module");
const analytics_module_1 = require("./analytics/analytics.module");
const reports_module_1 = require("./reports/reports.module");
const stock_module_1 = require("./stock/stock.module");
const shifts_module_1 = require("./shifts/shifts.module");
const quality_module_1 = require("./quality/quality.module");
const reagents_module_1 = require("./reagents/reagents.module");
const config_1 = require("@nestjs/config");
const serve_static_1 = require("@nestjs/serve-static");
const path_1 = require("path");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            database_module_1.DatabaseModule,
            auth_module_1.AuthModule,
            users_module_1.UsersModule,
            roles_module_1.RolesModule,
            permissions_module_1.PermissionsModule,
            refresh_token_module_1.RefreshTokenModule,
            area_module_1.AreaModule,
            department_module_1.DepartmentModule,
            equipment_module_1.EquipmentModule,
            events_module_1.EventsModule,
            analytics_module_1.AnalyticsModule,
            reports_module_1.ReportsModule,
            stock_module_1.StockModule,
            shifts_module_1.ShiftsModule,
            quality_module_1.QualityModule,
            reagents_module_1.ReagentsModule,
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            serve_static_1.ServeStaticModule.forRoot({
                rootPath: (0, path_1.join)(process.cwd(), 'uploads'),
                serveRoot: '/uploads',
                serveStaticOptions: { fallthrough: true },
            }),
        ],
        controllers: [app_controller_1.AppController],
        providers: [app_service_1.AppService],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map