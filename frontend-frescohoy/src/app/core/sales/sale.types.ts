import type { InventoryItem } from '@/app/core/inventory/inventory.types';
import type { PaymentMethod } from '@/app/core/payment-methods/payment-method.types';
import type { User } from '@/app/core/users/user.types';
import type { RowAction } from '@/app/core/utils/index.type';
import type { PaginationResponse } from '@/app/core/utils/status.type';

export type CartLine = {
    inventoryId: string;
    key: number;
    quantity: number;
};

export type SaleItemInput = {
    inventoryId: string;
    quantity: number;
};

export type SalePreviewItem = {
    inventoryId: string;
    productName: string;
    unitName: string;
    categoryName: string;
    quantity: number;
    unitPrice: string;
    daysToExpire: number | null;
    discountPercent: string;
    discountApplied: string;
    lineTotal: string;
    appliedRuleName: string | null;
};

export type SalePreviewResult = {
    paymentMethod: { id: string; name: string };
    subtotal: string;
    totalDiscount: string;
    total: string;
    items: SalePreviewItem[];
};

export type SaleItem = {
    id: string;
    saleId: string;
    inventoryId: string;
    inventory: InventoryItem;
    quantity: number;
    unitPrice: string;
    discountPercent: string;
    discountApplied: string;
    lineTotal: string;
};

export type Sale = {
    id: string;
    paymentMethodId: string;
    paymentMethod: PaymentMethod;
    userId: string | null;
    user: User | null;
    subtotal: string;
    totalDiscount: string;
    total: string;
    items: SaleItem[];
    createdAt: string;
};

export type SaleRow = Sale & {
    recordNumber: number;
    actions?: RowAction[];
};

export type SaleResponse = PaginationResponse<Sale>;
