import type { UserRole } from '@/app/core/auth/auth.types';
import type { InventoryLot } from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import type {
    PaginationResponse,
    SummaryResponse,
    TableRow,
} from '@/app/core/utils/pagination.type';

export type MovementType =
    | 'ENTRY'
    | 'FEFO_SALE'
    | 'RESCUE_SALE'
    | 'EXPIRED_LOSS';

export type MovementUserSummary = {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: UserRole;
}

export type InventoryMovement = {
    id: string;
    operationId: string;
    idCompany: string;
    idLot: string;
    idUser: string;
    movementType: MovementType;
    quantity: number;
    stockQuantityBefore: number;
    stockQuantityAfter: number;
    appliedUnitPrice: string;
    notes: string | null;
    movementDate: string;
    createdAt: string;
    lot?: InventoryLot;
    user?: MovementUserSummary;
}

export type InventoryMovementRow = TableRow<InventoryMovement>;

export type OfferOrderSummaryResponse = SummaryResponse<number | string>;

export type InventoryMovementResponse = PaginationResponse<InventoryMovement>;
