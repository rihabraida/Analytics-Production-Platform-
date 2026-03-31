import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { User } from '../database/schema';
export declare class AuthService {
    private usersService;
    private jwtService;
    private readonly db;
    constructor(usersService: UsersService, jwtService: JwtService, db: any);
    register(dto: CreateUserDto): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        firstName: string;
        lastName: string;
        email: string;
        phoneNumber: string;
        roleId: number;
        isActive: boolean;
    }>;
    login(user: Omit<User, 'password'>): Promise<{
        accessToken: string;
        user: {
            id: number;
            firstName: string;
            lastName: string;
            email: string;
            phoneNumber: string;
            roleId: number;
            roleName: any;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
}
