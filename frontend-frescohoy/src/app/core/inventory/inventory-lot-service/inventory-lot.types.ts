import type { Product } from '@/app/core/inventory/product-service/product.types';
import type {
    PaginationResponse,
    TableRow,
} from '@/app/core/utils/pagination.type';

export type UrgencySemaphore = 'GREEN' | 'YELLOW' | 'RED' | 'EXPIRED';

export type LotDerivedState =
    | 'ACTIVE'
    | 'EXPIRING_SOON'
    | 'LIQUIDATION'
    | 'DEPLETED'
    | 'BLOCKED';

export type CompanySummary = {
    id: string;
    code: string;
    tradeName: string;
    address: string;
    defaultPickupStart?: string;
    defaultPickupEnd?: string;
}

export type LiquidationOffer = {
    id: string;
    idCompany: string;
    idLot: string;
    discountPercentage: number;
    offerPrice: string;
    unitsAtRisk: number;
    pickupStartTime: string;
    pickupEndTime: string;
    isScheduleCustomized: boolean;
    isActive: boolean;
    createdAt?: string;
    updatedAt?: string;
    lot?: InventoryLot;
    company?: CompanySummary;
    daysRemaining?: number;
}

export type InventoryLot = {
    id?: string;
    idCompany?: string;
    idProduct: string;
    idProductUnit?: string;
    product?: Product | null;
    company?: CompanySummary | null;
    liquidationOffer?: LiquidationOffer | null;
    supplierName: string;
    lotCode: string;
    initialQuantity: number;
    currentStock?: number;
    unitCost: string | number;
    basePrice: string | number;
    entryDate: string;
    expirationDate: string | null;
    isBlocked?: boolean;
    daysRemaining?: number | null;
    dailyVelocity?: string;
    projectedSales?: string;
    estimatedUnitsAtRisk?: number;
    urgencySemaphore?: UrgencySemaphore;
    derivedState?: LotDerivedState;
    createdAt?: string;
    updatedAt?: string;
}

export type InventoryLotRow = TableRow<InventoryLot>;

export type InventoryLotResponse = PaginationResponse<InventoryLot>;
