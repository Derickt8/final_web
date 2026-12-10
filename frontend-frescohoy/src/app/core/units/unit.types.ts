import type { RowAction } from '@/app/core/utils/index.type';
import type { PaginationResponse } from '@/app/core/utils/status.type';

export type Unit = {
    id: string;
    name: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type UnitRow = Unit & {
    recordNumber: number;
    actions?: RowAction[];
};

export type UnitResponse = PaginationResponse<Unit>;
