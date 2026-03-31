import { Injectable, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { User,Role, users,roles } from '../database/schema';
import { eq } from 'drizzle-orm';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    @Inject('DATABASE_CONNECTION') private readonly db: any,
  ) {}

  async register(dto: CreateUserDto) {
    const user = await this.usersService.create(dto);
    const { password: _, ...result } = user;
    return result;
  }

  async login(user: Omit<User, 'password'>) {
    const payload = {
      sub:   user.id,
      email: user.email,
    };
 
    // ── Join the roles table to get the role name ──────────────────────────
    // This is the only change from your original login().
    // We fetch the role row so we can include roleName in the response.
    const [roleRow] = await this.db
      .select({ name: roles.name })
      .from(roles)
      .where(eq(roles.id, user.roleId))
      .limit(1);
 
    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id:          user.id,
        firstName:   user.firstName,
        lastName:    user.lastName,
        email:       user.email,
        phoneNumber: user.phoneNumber,
        roleId:      user.roleId,
        roleName:    roleRow?.name ?? 'operator',  
        isActive:    user.isActive,
        createdAt:   user.createdAt,
        updatedAt:   user.updatedAt,
      },
    };
  }
}
