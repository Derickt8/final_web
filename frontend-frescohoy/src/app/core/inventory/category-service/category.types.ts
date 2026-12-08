import type {
    PaginationResponse,
    SummaryResponse,
    TableRow,
} from '@/app/core/utils/pagination.type';

export type Category = {
    id?: string;
    idCompany?: string;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export type CategoryRow = TableRow<Category>;

export type CategorySummaryResponse = SummaryResponse;

export type CategoryResponse = PaginationResponse<Category>;
