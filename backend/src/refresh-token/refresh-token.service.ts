import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import type { DrizzleDB } from '../database/drizzle.provider';
import { refreshTokens } from '../database/schema';

@Injectable()
export class RefreshTokenService {
  constructor(
    @Inject('DATABASE_CONNECTION') private readonly db: DrizzleDB,
  ) {}

  async revokeAllForUser(userId: number): Promise<number> {
    const rows = await this.db
      .update(refreshTokens)
      .set({ isRevoked: true })
      .where(
        and(
          eq(refreshTokens.userId, userId),
          eq(refreshTokens.isRevoked, false),
        ),
      )
      .returning({ id: refreshTokens.id });
    return rows.length;
  }
}
