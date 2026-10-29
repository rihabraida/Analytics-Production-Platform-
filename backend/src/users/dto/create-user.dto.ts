import {
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  phoneNumber?: string;

  @IsString()
  @IsOptional()
  roleName?: string;

 
  @IsOptional()
  roleId?: number;

  @IsArray()
  @IsOptional()
  permissionIds?: string[];

  @IsString()
  @IsOptional()
  siteId?: string;

  @IsString()
  @IsOptional()
  zoneId?: string;
}
