import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { ReagentsController } from './reagents.controller';
import { ReagentsService } from './reagents.service';

@Module({
  imports: [DatabaseModule],
  controllers: [ReagentsController],
  providers: [ReagentsService],
  exports: [ReagentsService],
})
export class ReagentsModule {}
