import { Injectable, Inject } from '@nestjs/common';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { permissions } from 'src/database/schema/permission.schema';
import { eq } from 'drizzle-orm/sql/expressions/conditions';
import type { DrizzleDB } from 'src/database/drizzle.provider';

@Injectable()
export class PermissionsService {

  constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}
  async create(createPermissionDto: CreatePermissionDto) {
    const excistedPermission = await this.findByAction(createPermissionDto.action);
        if(excistedPermission) {
          throw new Error('Permission already exists');
        }
        const result = await this.db
          .insert(permissions)
          .values({
            action: createPermissionDto.action,
            description: createPermissionDto.description,
          })
          .returning();
    
        return result[0];
  }

  findByAction(action: string) {
    return this.db
      .select()
      .from(permissions)
      .where(eq(permissions.action, action))
      .limit(1)
      .then((res) => res[0]);
  }

  findAll() {
    return this.db.select().from(permissions);
    
  }

  findOne(id: number) {
    return this.db
      .select()
      .from(permissions)
      .where(eq(permissions.id, id))
      .limit(1)
      .then((res) => res[0]);
  }

  update(id: number, updatePermissionDto: UpdatePermissionDto) {
    return this.db
      .update(permissions)  
      .set({
        action: updatePermissionDto.action,
        description: updatePermissionDto.description,
      })
      .where(eq(permissions.id, id))
      .returning();
  }

  remove(id: number) {
    return this.db
      .delete(permissions)
      .where(eq(permissions.id, id))
      .returning();
  }
}
