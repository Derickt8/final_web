import type { Unit } from '@/app/core/administration/unit-service/unit.types';
import type { Product } from '@/app/core/inventory/product-service/product.types';
import type {
    PaginationResponse,
    SummaryResponse,
    TableRow,
} from '@/app/core/utils/pagination.type';

export type ProductUnit = {
    id?: string;
    idCompany?: string;
    idProduct: string;
    idUnit: string;
    code: string;
    name: string;
    conversionFactor: number;
    isBaseUnit: boolean;
    isPurchaseUnit: boolean;
    isSaleUnit: boolean;
    isActive: boolean;
    product?: Pick<Product, 'id' | 'code' | 'name' | 'unitMeasure'>;
    unit?: Unit;
    createdAt?: string;
    updatedAt?: string;
}

export type ProductUnitRow = TableRow<ProductUnit>;

export type ProductUnitSummaryResponse = SummaryResponse;

export type ProductUnitResponse = PaginationResponse<ProductUnit>;
