import { Pool } from 'pg';
import * as schema from './schema';
import { drizzle } from 'drizzle-orm/node-postgres';
import { ConfigService } from '@nestjs/config';
export declare const DrizzleProvider: {
    provide: string;
    inject: (typeof ConfigService)[];
    useFactory: (configService: ConfigService) => Promise<import("drizzle-orm/node-postgres").NodePgDatabase<typeof schema> & {
        $client: Pool;
    }>;
};
export type DrizzleDB = ReturnType<typeof drizzle>;
