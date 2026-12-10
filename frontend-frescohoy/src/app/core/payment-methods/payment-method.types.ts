import type { RowAction } from '@/app/core/utils/index.type';
import type { PaginationResponse } from '@/app/core/utils/status.type';

export type PaymentMethod = {
    id: string;
    name: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type PaymentMethodRow = PaymentMethod & {
    recordNumber: number;
    actions?: RowAction[];
};

export type PaymentMethodResponse = PaginationResponse<PaymentMethod>;
