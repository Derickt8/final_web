import type { Category } from '@/app/core/categories/category.types';
import type { PaymentMethod } from '@/app/core/payment-methods/payment-method.types';
import type { Unit } from '@/app/core/units/unit.types';
import type { RowAction } from '@/app/core/utils/index.type';
import type { PaginationResponse } from '@/app/core/utils/status.type';

export type DiscountRule = {
    id: string;
    name: string;
    discountPercent: string | number;
    categoryId: string | null;
    unitId: string | null;
    paymentMethodId: string | null;
    category: Category | null;
    unit: Unit | null;
    paymentMethod: PaymentMethod | null;
    minQuantity: number | null;
    maxDaysToExpire: number | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type DiscountRuleRow = DiscountRule & {
    recordNumber: number;
    actions?: RowAction[];
};

export type DiscountRuleResponse = PaginationResponse<DiscountRule>;
