import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RolePermissionsService } from './role-permissions.service';
import { Roles } from '../guards/roles/roles.decorator';
import { RolesGuard } from '../guards/roles/roles.guard';


@Controller('roles')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class RolesController {
  constructor(
    private readonly rolesService: RolesService,
    private readonly rolePermissionsService: RolePermissionsService
  ) {}

  @Post()
  @Roles('admin')
  async create(@Body() dto: CreateRoleDto) {
    const role = await this.rolesService.create(dto)
    if (dto.permissionIds?.length) {
      await this.rolePermissionsService.setPermissions(role.id, dto.permissionIds)
    }
    return this.rolesService.findAll().then(r => r.find(x => x.id === role.id))
  }

  @Get()
  findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.rolesService.findOne(+id);
  }

  @Patch(':id')
  @Roles('admin')
  async update(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    await this.rolesService.update(+id, dto)
    if (dto.permissionIds !== undefined) {
      await this.rolePermissionsService.setPermissions(+id, dto.permissionIds)
    }
    return this.rolesService.findAll().then(r => r.find(x => x.id === +id))
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.rolesService.remove(+id);
  }
}
