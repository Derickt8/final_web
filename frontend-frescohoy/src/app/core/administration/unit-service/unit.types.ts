import type {
    PaginationResponse,
    SummaryResponse,
    TableRow,
} from '@/app/core/utils/pagination.type';

export type Unit = {
    id?: string;
    code: string;
    name: string;
    symbol: string;
    allowsDecimals: boolean;
    isActive: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export type UnitRow = TableRow<Unit>;

export type UnitSummaryResponse = SummaryResponse;

export type UnitResponse = PaginationResponse<Unit>;
