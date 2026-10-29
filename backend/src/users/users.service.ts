import { BadRequestException, ConflictException, Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import * as bcrypt from 'bcrypt';
import type { DrizzleDB } from '../database/drizzle.provider';
import { rolePermissions, roles, users, NewUser, User } from '../database/schema';
import { CreateUserDto } from './dto/create-user.dto';
import type { UserEntity } from './entities/user.entity';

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
export class UsersService {
  constructor(@Inject('DATABASE_CONNECTION') private db: DrizzleDB) {}

  private normalizeRoleName(roleName?: string) {
    return roleName?.trim().toLowerCase();
  }

  private resolveSiteLabel(siteId?: string, primarySite?: string) {
    const raw = (siteId ?? primarySite ?? '').trim();
    if (!raw) return undefined;
    return SITE_LABELS[raw] ?? raw;
  }

  private resolveZoneLabel(zoneId?: string, zone?: string) {
    const raw = (zoneId ?? zone ?? '').trim();
    if (!raw) return undefined;
    return ZONE_LABELS[raw] ?? raw;
  }

  private toSiteId(primarySite?: string | null) {
    const key = primarySite?.trim().toLowerCase();
    if (!key) return '';
    return SITE_IDS[key] ?? key;
  }

  private toZoneId(zone?: string | null) {
    const key = zone?.trim().toLowerCase();
    if (!key) return '';
    return ZONE_IDS[key] ?? key;
  }

  private async getRoleRow(roleId: number) {
    const [roleRow] = await this.db
      .select({ id: roles.id, name: roles.name })
      .from(roles)
      .where(eq(roles.id, roleId))
      .limit(1);

    return roleRow;
  }

  private async getPermissionIds(roleId: number): Promise<string[]> {
    const rows = await this.db
      .select({ permissionId: rolePermissions.permissionId })
      .from(rolePermissions)
      .where(eq(rolePermissions.roleId, roleId));

    return rows.map(row => String(row.permissionId));
  }

  private async mapUser(user: User): Promise<UserEntity> {
    const roleRow = await this.getRoleRow(user.roleId);
    const permissionIds = await this.getPermissionIds(user.roleId);
    const roleName = (roleRow?.name ?? '').toUpperCase();
    const primarySite = user.primarySite ?? '';
    const zone = user.zone ?? '';

    return {
      id: String(user.id),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phoneNumber,
      phoneNumber: user.phoneNumber,
      role: roleName,
      roleName,
      roleId: user.roleId,
      primarySite,
      zone: zone || undefined,
      siteId: this.toSiteId(primarySite),
      zoneId: this.toZoneId(zone),
      permissionIds,
      status: user.isActive ? 'ACTIVE' : 'INACTIVE',
      lastActivity: user.updatedAt ? new Date(user.updatedAt).toISOString() : new Date(user.createdAt).toISOString(),
    };
  }

  private async resolveRoleId(dto: Pick<CreateUserDto, 'roleId' | 'roleName'>): Promise<number> {
    if (typeof dto.roleId === 'number') return dto.roleId;

    const normalized = this.normalizeRoleName(dto.roleName);
    if (!normalized) {
      throw new BadRequestException('roleName or roleId is required');
    }

    const [roleRow] = await this.db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.name, normalized))
      .limit(1);

    if (!roleRow) {
      throw new BadRequestException(`Unknown role: ${dto.roleName}`);
    }

    return roleRow.id;
  }

  private normalizePhone(dto: Pick<CreateUserDto, 'phone' | 'phoneNumber'>) {
    // Accept missing phone (frontend treats phone as optional).
    // Ensure we always return a trimmed string (DB `phoneNumber` is NOT NULL,
    // so an empty string is used when no phone was provided).
    const phone = String(dto.phone ?? dto.phoneNumber ?? '').trim();
    return phone;
  }

  private async buildInsertValues(dto: CreateUserDto): Promise<NewUser> {
    const roleId = await this.resolveRoleId(dto);

    return {
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      email: dto.email.trim().toLowerCase(),
      password: await bcrypt.hash(dto.password, 10),
      roleId,
      phoneNumber: this.normalizePhone(dto),
      primarySite: this.resolveSiteLabel(dto.siteId),
      zone: this.resolveZoneLabel(dto.zoneId),
    } satisfies NewUser;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const result = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return result[0];
  }

  async findById(id: number): Promise<User | undefined> {
    const result = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return result[0];
  }

  async findAll(): Promise<UserEntity[]> {
    
    const rows = await this.db.select().from(users);
    console.log(`Fetched ${rows.length} users from the database.`);
    return Promise.all(rows.map(row => this.mapUser(row)));
  }

  async findOne(id: number): Promise<UserEntity | undefined> {
    const user = await this.findById(id);
    return user ? this.mapUser(user) : undefined;
  }

  async create(dto: CreateUserDto): Promise<UserEntity> {
    const existing = await this.findByEmail(dto.email);
    console.log('Checking for existing user with email:', dto.email, 'Found:', !!existing);
    if (existing) throw new ConflictException('Email already in use');

    const values = await this.buildInsertValues(dto);
    console.log('Inserting user with values:', values);
    const result = await this.db
      .insert(users)
      .values(values)
      .returning();

    return this.mapUser(result[0]);
  }

  async update(id: number, dto: Partial<CreateUserDto>): Promise<UserEntity> {
    const existing = await this.findById(id);
    if (!existing) throw new Error('User not found');

    if (dto.email && dto.email !== existing.email) {
      const emailTaken = await this.findByEmail(dto.email);
      if (emailTaken) throw new ConflictException('Email already in use');
    }

    let passwordHash: string | undefined;
    if (dto.password) {
      passwordHash = await bcrypt.hash(dto.password, 10);
    }

    const roleId = dto.roleId ?? (dto.roleName ? await this.resolveRoleId(dto) : existing.roleId);
    const phoneNumber = dto.phone ?? dto.phoneNumber ?? existing.phoneNumber;

    const result = await this.db
      .update(users)
      .set({
        firstName: dto.firstName ?? existing.firstName,
        lastName: dto.lastName ?? existing.lastName,
        email: dto.email?.trim().toLowerCase() ?? existing.email,
        roleId,
        phoneNumber: this.normalizePhone({ phone: phoneNumber }),
        primarySite: dto.siteId !== undefined ? this.resolveSiteLabel(dto.siteId) : existing.primarySite,
        zone: dto.zoneId !== undefined ? this.resolveZoneLabel(dto.zoneId) : existing.zone,
        ...(passwordHash ? { password: passwordHash } : {}),
      })
      .where(eq(users.id, id))
      .returning();

    return this.mapUser(result[0]);
  }


  async remove(id: number): Promise<void> {
    await this.db
      .delete(users)
      .where(eq(users.id, id));
  }
}
