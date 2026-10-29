import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AreaController } from './area.controller';
import { AreaService } from './area.service';

@Module({
  imports: [DatabaseModule],
  controllers: [AreaController],
  providers: [AreaService],
  exports: [AreaService],
})
export class AreaModule {}
