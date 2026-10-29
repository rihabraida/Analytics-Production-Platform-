import type { DrizzleDB } from 'src/database/drizzle.provider';
export declare class RolePermissionsService {
    private db;
    constructor(db: DrizzleDB);
    setPermissions(roleId: number, permissionIds: number[]): Promise<{
        roleId: number;
        permissionId: number;
    }[]>;
    getPermissionIds(roleId: number): Promise<number[]>;
}
