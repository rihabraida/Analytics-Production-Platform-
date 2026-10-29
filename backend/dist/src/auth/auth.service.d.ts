import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { User } from '../database/schema';
import { RefreshTokenService } from '../refresh-token/refresh-token.service';
export declare class AuthService {
    private usersService;
    private jwtService;
    private refreshTokenService;
    private readonly db;
    constructor(usersService: UsersService, jwtService: JwtService, refreshTokenService: RefreshTokenService, db: any);
    signOut(userId: number): Promise<{
        ok: boolean;
        revoked: number;
    }>;
    register(dto: CreateUserDto): Promise<import("../users/entities/user.entity").UserEntity>;
    login(user: Omit<User, 'password'>): Promise<{
        accessToken: string;
        user: {
            id: number;
            firstName: string;
            lastName: string;
            email: string;
            phone: string;
            phoneNumber: string;
            roleId: number;
            role: any;
            roleName: any;
            primarySite: string;
            zone: string;
            siteId: string;
            zoneId: string;
            permissions: string[];
            permissionIds: string[];
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
}
