import type { DrizzleDB } from '../database/drizzle.provider';
import { User } from '../database/schema';
import { CreateUserDto } from './dto/create-user.dto';
export declare class UsersService {
    private db;
    constructor(db: DrizzleDB);
    findByEmail(email: string): Promise<User | undefined>;
    findById(id: number): Promise<User | undefined>;
    create(dto: CreateUserDto): Promise<User>;
}
