import type { Category } from '@/app/core/inventory/category-service/category.types';
import type { ProductUnit } from '@/app/core/inventory/product-unit-service/product-unit.types';
import type {
    PaginationResponse,
    SummaryResponse,
    TableRow,
} from '@/app/core/utils/pagination.type';

export type Product = {
    id?: string;
    idCompany?: string;
    idCategory: string;
    idBaseUnit?: string;
    code: string;
    name: string;
    categoryName?: string;
    category?: Category;
    description: string | null;
    unitMeasure?: string;
    basePrice: string | number;
    isPerishable: boolean;
    isActive: boolean;
    productUnits?: ProductUnit[];
    createdAt?: string;
    updatedAt?: string;
}

export type ProductRow = TableRow<Product>;

export type ProductSummaryResponse = SummaryResponse;

export type ProductResponse = PaginationResponse<Product>;
