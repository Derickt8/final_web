import type { RowAction } from '@/app/core/utils/index.type';
import type { PaginationResponse } from '@/app/core/utils/status.type';

export type Category = {
    id: string;
    name: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type CategoryRow = Category & {
    recordNumber: number;
    actions?: RowAction[];
};

export type CategoryResponse = PaginationResponse<Category>;
