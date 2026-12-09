import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Category } from '@/app/core/services/categories.service';
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import type { Unit } from '@/app/core/services/units.service';
import { environment } from '@/environments/environment';

export type DiscountRule = {
    id: string;
    name: string;
    discountPercent: string;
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

export type DiscountRulePayload = {
    name: string;
    discountPercent: number;
    categoryId?: string | null;
    unitId?: string | null;
    paymentMethodId?: string | null;
    minQuantity?: number | null;
    maxDaysToExpire?: number | null;
};

@Injectable({ providedIn: 'root' })
export class DiscountRulesService {
    private readonly _http = inject(HttpClient);
    private readonly _url = `${environment.serviceInventory}/discount-rules`;

    getAll(): Observable<DiscountRule[]> {
        return this._http.get<DiscountRule[]>(this._url);
    }

    create(payload: DiscountRulePayload): Observable<DiscountRule> {
        return this._http.post<DiscountRule>(this._url, payload);
    }

    update(
        id: string,
        payload: DiscountRulePayload,
    ): Observable<DiscountRule> {
        return this._http.patch<DiscountRule>(`${this._url}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<DiscountRule> {
        return this._http.patch<DiscountRule>(`${this._url}/${id}/status`, {
            isActive,
        });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._url}/${id}`);
    }
}
