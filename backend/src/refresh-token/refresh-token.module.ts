import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { RefreshTokenService } from './refresh-token.service';

@Module({
  imports: [DatabaseModule],
  providers: [RefreshTokenService],
  exports: [RefreshTokenService],
})
export class RefreshTokenModule {}
