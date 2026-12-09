import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { InventoryItem } from '@/app/core/services/inventory.service';
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import type { User } from '@/app/core/services/users.service';
import { environment } from '@/environments/environment';

export type SaleItemInput = {
    inventoryId: string;
    quantity: number;
};

export type CreateSalePayload = {
    paymentMethodId: string;
    items: SaleItemInput[];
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

@Injectable({ providedIn: 'root' })
export class SalesService {
    private readonly _http = inject(HttpClient);
    private readonly _url = `${environment.serviceInventory}/sales`;

    preview(payload: CreateSalePayload): Observable<SalePreviewResult> {
        return this._http.post<SalePreviewResult>(
            `${this._url}/preview`,
            payload,
        );
    }

    create(payload: CreateSalePayload): Observable<Sale> {
        return this._http.post<Sale>(this._url, payload);
    }

    getAll(): Observable<Sale[]> {
        return this._http.get<Sale[]>(this._url);
    }
}
