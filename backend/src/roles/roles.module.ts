import { Module } from '@nestjs/common';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { DatabaseModule } from '../database/database.module';
import { RolePermissionsService } from './role-permissions.service';
@Module({
  
  imports: [DatabaseModule],
  controllers: [RolesController],
  providers: [RolesService, RolePermissionsService],
})
export class RolesModule {}
