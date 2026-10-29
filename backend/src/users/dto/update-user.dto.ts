import { IsArray, IsEmail, IsOptional, IsString, MinLength } from 'class-validator'

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  firstName?: string

  @IsString()
  @IsOptional()
  lastName?: string

  @IsEmail()
  @IsOptional()
  email?: string

  @IsString()
  @IsOptional()
  phone?: string

  @IsString()
  @IsOptional()
  phoneNumber?: string

  @IsString()
  @MinLength(8)
  @IsOptional()
  password?: string


  @IsString()
  @IsOptional()
  roleName?: string


  @IsOptional()
  roleId?: number

  @IsArray()
  @IsOptional()
  permissionIds?: string[]

  @IsString()
  @IsOptional()
  siteId?: string

  @IsString()
  @IsOptional()
  zoneId?: string
}