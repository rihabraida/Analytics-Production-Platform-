import { Module } from '@nestjs/common'
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt'
import { PassportModule } from '@nestjs/passport'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { AuthService } from './auth.service'
import { AuthController } from './auth.controller'
import { LocalStrategy } from './strategies/local.strategy'
import { JwtStrategy } from './strategies/jwt.strategy'
import { UsersModule } from '../users/users.module'
import { DatabaseModule } from '../database/database.module'
import { RefreshTokenModule } from '../refresh-token/refresh-token.module'

@Module({
  imports: [
    ConfigModule,
    UsersModule,
    DatabaseModule,
    RefreshTokenModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService): JwtModuleOptions => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        // Match the NextAuth session lifetime (8h = one shift) so the cookie's
        // accessToken doesn't expire before the session does. The refresh-token
        // module is the proper fix; until that's wired into the frontend, lifetimes
        // must agree or every guarded API call after 15min returns 401.
        signOptions: {
          expiresIn: '8h' as any,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [AuthService, LocalStrategy, JwtStrategy],
  controllers: [AuthController],
})
export class AuthModule {}
