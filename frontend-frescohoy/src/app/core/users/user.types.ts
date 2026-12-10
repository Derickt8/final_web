import type { UserRole } from '@/app/core/auth/auth.types';
import type { RowAction } from '@/app/core/utils/index.type';
import type { PaginationResponse } from '@/app/core/utils/status.type';

export type User = {
    id: string;
    fullName: string;
    email: string;
    password?: string;
    role: UserRole;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type UserRow = User & {
    recordNumber: number;
    actions?: RowAction[];
};

export type UserResponse = PaginationResponse<User>;
