import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { RefreshTokenModule } from './refresh-token/refresh-token.module';

import { AreaModule } from './area/area.module';
import { DepartmentModule } from './department/department.module';
import { EquipmentModule } from './equipment/equipment.module';
import { EventsModule } from './events/events.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { ReportsModule } from './reports/reports.module';
import { StockModule } from './stock/stock.module';
import { ShiftsModule } from './shifts/shifts.module';
import { QualityModule } from './quality/quality.module';
import { ReagentsModule } from './reagents/reagents.module';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    RefreshTokenModule,
    AreaModule,
    DepartmentModule,
    EquipmentModule,
    EventsModule,
    AnalyticsModule,
    ReportsModule,
    StockModule,
    ShiftsModule,
    QualityModule,
    ReagentsModule,
    ConfigModule.forRoot({ isGlobal: true }),
    // Serve generated PDFs at http://<backend>/uploads/reports/<file>.pdf
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: { fallthrough: true },
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
