import { Injectable, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { User,Role, users,roles, rolePermissions, permissions } from '../database/schema';
import { eq } from 'drizzle-orm';
import { RefreshTokenService } from '../refresh-token/refresh-token.service';

const SITE_LABELS: Record<string, string> = {
  jorf: 'Jorf Lasfar',
  khouribga: 'Khouribga',
  benguerir: 'Benguerir',
  safi: 'Safi',
};

const ZONE_LABELS: Record<string, string> = {
  global: 'Global',
  flotation: 'Flotation',
  milling: 'Milling',
  logistics: 'Logistics',
};

const SITE_IDS = Object.fromEntries(Object.entries(SITE_LABELS).map(([id, label]) => [label.toLowerCase(), id]));
const ZONE_IDS = Object.fromEntries(Object.entries(ZONE_LABELS).map(([id, label]) => [label.toLowerCase(), id]));

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private refreshTokenService: RefreshTokenService,
    @Inject('DATABASE_CONNECTION') private readonly db: any,
  ) {}

  async signOut(userId: number) {
    const revoked = await this.refreshTokenService.revokeAllForUser(userId);
    return { ok: true, revoked };
  }

  async register(dto: CreateUserDto) {
    const user = await this.usersService.create(dto);
    return user;
  }

  async login(user: Omit<User, 'password'>) {
    const payload = {
      sub:   user.id,
      email: user.email,
    };
 
    // Resolve role name + the action strings granted to that role.
    const [roleRow] = await this.db
      .select({ name: roles.name })
      .from(roles)
      .where(eq(roles.id, user.roleId))
      .limit(1);

    const permRows = await this.db
      .select({ action: permissions.action })
      .from(rolePermissions)
      .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
      .where(eq(rolePermissions.roleId, user.roleId));

    const permissionActions: string[] = permRows.map((p: { action: string }) => p.action);

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id:          user.id,
        firstName:   user.firstName,
        lastName:    user.lastName,
        email:       user.email,
        phone:       user.phoneNumber,
        phoneNumber: user.phoneNumber,
        roleId:      user.roleId,
        role:        (roleRow?.name ?? 'operator').toUpperCase(),
        roleName:    (roleRow?.name ?? 'operator').toUpperCase(),
        primarySite: user.primarySite ?? '',
        zone:        user.zone ?? '',
        siteId:      SITE_IDS[(user.primarySite ?? '').toLowerCase()] ?? (user.primarySite ?? ''),
        zoneId:      ZONE_IDS[(user.zone ?? '').toLowerCase()] ?? (user.zone ?? ''),
        permissions: permissionActions,
        permissionIds: permissionActions, // legacy field name still consumed by frontend
        isActive:    user.isActive,
        createdAt:   user.createdAt,
        updatedAt:   user.updatedAt,
      },
    };
  }
}
