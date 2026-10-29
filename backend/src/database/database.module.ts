import { Module } from '@nestjs/common';
import { DrizzleProvider } from './drizzle.provider';
import { ConfigModule } from '@nestjs/config';
import { SeedService } from './seed.service';

@Module({
  imports: [ConfigModule],
  providers: [DrizzleProvider, SeedService],
  exports: [DrizzleProvider],
})
export class DatabaseModule {}
