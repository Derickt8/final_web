import type {
    InventoryLot,
    LiquidationOffer,
    LotDerivedState,
} from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import type { MovementType } from '@/app/core/inventory/inventory-movement-service/inventory-movement.types';
import type {
    PaginationResponse,
    SummaryResponse,
    TableRow,
} from '@/app/core/utils/pagination.type';

export type AuditDetailAction =
    | 'BLOCKED_EXPIRED'
    | 'LIQUIDATION_ACTIVATED'
    | 'LIQUIDATION_MAINTAINED';

export type MonitorSummaryResponse = SummaryResponse<number | string>;

export type DashboardMonitorResponse = {
    lotStateFilter?: LotDerivedState | '';
} & PaginationResponse<InventoryLot>

export type AuditDetailItem = {
    idLot: string;
    lotCode: string;
    productName: string;
    action: AuditDetailAction;
    daysRemaining: number;
    currentStock: number;
    dailyVelocity: string;
    projectedSales: string;
    discountPercentage: number;
    offerPrice: string | null;
}

export type AuditResult = {
    auditDate: string;
    expiredLotsBlocked: number;
    totalWasteUnits: number;
    totalWasteValue: string;
    offersActivatedOrUpdated: number;
    offersDeactivated: number;
    totalUnitsAtRisk: number;
    details: AuditDetailItem[];
}

export type DispatchBreakdownItem = {
    idLot: string;
    lotCode: string;
    expirationDate: string | null;
    quantityDeducted: number;
    basePrice: string;
    appliedPrice: string;
    subtotal: string;
    savedAmount: string;
    movementType: MovementType;
    stockBefore: number;
    stockAfter: number;
    lotBlockedAfter: boolean;
    offerActiveAfter: boolean;
}

export type DispatchResult = {
    operationId: string;
    idProduct: string;
    productCode: string;
    productName: string;
    unitMeasure: string;
    requestedQuantity: number;
    totalAmount: string;
    normalTotalAmount: string;
    savedAmount: string;
    executedAt: string;
    breakdown: DispatchBreakdownItem[];
}

export type LiquidationOfferRow = TableRow<LiquidationOffer>;

export type MarketplaceOfferResponse = PaginationResponse<LiquidationOffer>;
