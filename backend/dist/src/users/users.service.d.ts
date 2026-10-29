import type { DrizzleDB } from '../database/drizzle.provider';
import { User } from '../database/schema';
import { CreateUserDto } from './dto/create-user.dto';
import type { UserEntity } from './entities/user.entity';
export declare class UsersService {
    private db;
    constructor(db: DrizzleDB);
    private normalizeRoleName;
    private resolveSiteLabel;
    private resolveZoneLabel;
    private toSiteId;
    private toZoneId;
    private getRoleRow;
    private getPermissionIds;
    private mapUser;
    private resolveRoleId;
    private normalizePhone;
    private buildInsertValues;
    findByEmail(email: string): Promise<User | undefined>;
    findById(id: number): Promise<User | undefined>;
    findAll(): Promise<UserEntity[]>;
    findOne(id: number): Promise<UserEntity | undefined>;
    create(dto: CreateUserDto): Promise<UserEntity>;
    update(id: number, dto: Partial<CreateUserDto>): Promise<UserEntity>;
    remove(id: number): Promise<void>;
}
