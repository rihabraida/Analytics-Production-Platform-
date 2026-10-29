import {
  Controller,
  Get,
  HttpCode,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  create(@Body() dto: CreateUserDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  
  @UseGuards(AuthGuard('local'))
  login(@Request() req) {
    console.log("[AuthController] Login successful, generating JWT for user:", req.user);
    return this.authService.login(req.user);
  }

  @Post('me')
  @UseGuards(AuthGuard('jwt'))
  me(@Request() req) {
    return req.user;
  }

  @Post('signout')
  @HttpCode(200)
  @UseGuards(AuthGuard('jwt'))
  signOut(@Request() req) {
    return this.authService.signOut(req.user.id);
  }
}
