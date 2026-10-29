import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { DrizzleDB } from '../../database/drizzle.provider';
export declare class RolesGuard implements CanActivate {
    private readonly reflector;
    private db;
    constructor(reflector: Reflector, db: DrizzleDB);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
