import type { Category } from '@/app/core/categories/category.types';
import type { Unit } from '@/app/core/units/unit.types';
import type { RowAction } from '@/app/core/utils/index.type';
import type { PaginationResponse } from '@/app/core/utils/status.type';

export type Product = {
    id: string;
    name: string;
    description: string | null;
    price: string | number;
    isPerishable: boolean;
    categoryId: string;
    unitId: string;
    category: Category;
    unit: Unit;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type ProductRow = Product & {
    recordNumber: number;
    actions?: RowAction[];
};

export type ProductResponse = PaginationResponse<Product>;
