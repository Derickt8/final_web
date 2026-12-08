import type { RowAction } from '@/app/core/utils/index.type';

export type PaginationResponse<T> = {
    data: T[];
    total: number;
    page: number;
    limit: number;
}

export type SummaryResponse<TCount extends number | string = number> = {
    id: number;
    title: string;
    count: TCount;
    description: string;
}

export type TableRowMetadata = {
    recordNumber: number;
    actions?: RowAction[];
}

export type TableRow<T extends object> = T & TableRowMetadata;
