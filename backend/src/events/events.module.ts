import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AreaModule } from '../area/area.module';
import { DepartmentModule } from '../department/department.module';
import { EquipmentModule } from '../equipment/equipment.module';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({
  imports: [
    DatabaseModule,
    AreaModule,
    DepartmentModule,
    EquipmentModule,
  ],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}