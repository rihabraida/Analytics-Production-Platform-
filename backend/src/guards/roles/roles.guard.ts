import {
  CanActivate, ExecutionContext, Inject, Injectable, ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { eq } from 'drizzle-orm';
import type { DrizzleDB } from '../../database/drizzle.provider';
import { roles } from '../../database/schema';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject('DATABASE_CONNECTION') private db: DrizzleDB,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No @Roles() metadata — route is open to any authenticated user.
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest();
    const user = req.user as { id?: number; roleId?: number } | undefined;

    if (!user?.roleId) {
      throw new ForbiddenException('Authenticated user has no role');
    }

    const [row] = await this.db
      .select({ name: roles.name })
      .from(roles)
      .where(eq(roles.id, user.roleId))
      .limit(1);

    const name = row?.name?.toLowerCase();
    if (!name || !required.includes(name)) {
      throw new ForbiddenException('Insufficient role');
    }

    return true;
  }
}
