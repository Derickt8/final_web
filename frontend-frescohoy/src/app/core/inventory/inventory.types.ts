import type { Product } from '@/app/core/products/product.types';
import type { RowAction } from '@/app/core/utils/index.type';
import type { PaginationResponse } from '@/app/core/utils/status.type';

export type InventoryItem = {
    id: string;
    productId: string;
    product: Product;
    stock: number;
    expirationDate: string | null;
    daysToExpire: number | null;
    createdAt: string;
    updatedAt: string;
};

export type InventoryRow = InventoryItem & {
    recordNumber: number;
    actions?: RowAction[];
};

export type InventoryResponse = PaginationResponse<InventoryItem>;
