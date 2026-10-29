import { Inject, Injectable,  } from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { rolePermissions, roles, permissions } from 'src/database/schema';
import { eq } from 'drizzle-orm/sql/expressions/conditions';
import  type {DrizzleDB } from 'src/database/drizzle.provider';

@Injectable()
export class RolesService {
  constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

  async create(createRoleDto: CreateRoleDto) {
    const excistedRole = await this.findByName(createRoleDto.name);
    if(excistedRole) {
      throw new Error('Role already exists');
    }
    const result = await this.db
      .insert(roles)
      .values({
        name: createRoleDto.name,
        description: createRoleDto.description,
      })
      .returning();

    return result[0];
  }

  async findAll() {
    // get all roles
    const allRoles = await this.db.select().from(roles)

    // for each role, get its permission ids
    const result = await Promise.all(
      allRoles.map(async (role) => {
        const perms = await this.db
          .select({ permissionId: rolePermissions.permissionId })
          .from(rolePermissions)
          .where(eq(rolePermissions.roleId, role.id))

        return {
          ...role,
          permissionIds: perms.map(p => p.permissionId),
        }
      })
    )

    return result
      
  }
  async findByName(name: string) {

    const result = await this.db
      .select()
      .from(roles)
      .where(eq(roles.name, name))
      .limit(1);
    return result[0];
  }

  findOne(id: number) {
    return this.db
      .select()
      .from(roles)
      .where(eq(roles.id, id))
      .limit(1)
      .then((res) => res[0]);
    
  }

  update(id: number, updateRoleDto: UpdateRoleDto) {
    return this.db
      .update(roles)
      .set({
        name: updateRoleDto.name,
        description: updateRoleDto.description,
      })
      .where(eq(roles.id, id))
      .returning();
  }

  remove(id: number) {
    return this.db
      .delete(roles)
      .where(eq(roles.id, id))
      .returning();
  }


 
  async findById(id: number) {
    const result = await this.db
      .select()
      .from(roles)
      .where(eq(roles.id, id))
      .limit(1);
    return result[0];
  }
}