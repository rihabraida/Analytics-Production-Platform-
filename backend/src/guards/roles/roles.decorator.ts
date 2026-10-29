import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Restrict a route to one or more role names (case-insensitive).
 * Must be paired with both `AuthGuard('jwt')` and `RolesGuard`.
 *
 *   @UseGuards(AuthGuard('jwt'), RolesGuard)
 *   @Roles('admin')
 *   @Post()
 *   create(...) { ... }
 */
export const Roles = (...roles: string[]) =>
  SetMetadata(ROLES_KEY, roles.map(r => r.toLowerCase()));
