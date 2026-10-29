export type UserStatus = 'ACTIVE' | 'INACTIVE';
export interface UserEntity {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    phoneNumber: string;
    role: string;
    roleName: string;
    roleId: number;
    primarySite: string;
    zone?: string;
    siteId: string;
    zoneId: string;
    permissionIds: string[];
    status: UserStatus;
    lastActivity: string;
}
