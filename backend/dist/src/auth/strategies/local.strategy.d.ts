import { UsersService } from './../../users/users.service';
import { Strategy } from 'passport-local';
declare const LocalStrategy_base: new (...args: [] | [options: import("passport-local").IStrategyOptionsWithRequest] | [options: import("passport-local").IStrategyOptions]) => Strategy & {
    validate(...args: any[]): unknown;
};
export declare class LocalStrategy extends LocalStrategy_base {
    private usersService;
    constructor(usersService: UsersService);
    validate(email: string, password: string): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        firstName: string;
        lastName: string;
        email: string;
        phoneNumber: string;
        primarySite: string | null;
        zone: string | null;
        roleId: number;
        isActive: boolean;
    }>;
}
export {};
