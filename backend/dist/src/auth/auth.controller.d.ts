import { AuthService } from './auth.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    create(dto: CreateUserDto): Promise<import("../users/entities/user.entity").UserEntity>;
    login(req: any): Promise<{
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
    me(req: any): any;
    signOut(req: any): Promise<{
        ok: boolean;
        revoked: number;
    }>;
}
