import { AuthService } from './auth.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    create(dto: CreateUserDto): Promise<{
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
    login(req: any): Promise<{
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
    me(req: any): any;
}
