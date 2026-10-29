import { OnModuleInit } from '@nestjs/common';
import type { DrizzleDB } from './drizzle.provider';
export declare class SeedService implements OnModuleInit {
    private db;
    private readonly logger;
    constructor(db: DrizzleDB);
    onModuleInit(): Promise<void>;
    private seedPermissions;
    private seedRoles;
}
