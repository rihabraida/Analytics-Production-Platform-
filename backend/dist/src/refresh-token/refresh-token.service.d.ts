import type { DrizzleDB } from '../database/drizzle.provider';
export declare class RefreshTokenService {
    private readonly db;
    constructor(db: DrizzleDB);
    revokeAllForUser(userId: number): Promise<number>;
}
