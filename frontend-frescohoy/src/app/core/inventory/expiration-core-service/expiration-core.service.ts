import type { Observable } from 'rxjs';
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type {
    LiquidationOffer,
    LotDerivedState,
} from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import { environment } from '@/environments/environment';
import type {
    AuditResult,
    DashboardMonitorResponse,
    DispatchResult,
    MarketplaceOfferResponse,
    MonitorSummaryResponse,
} from './expiration-core.types';

@Injectable({
    providedIn: 'root',
})
export class ExpirationCoreService {
    private readonly _httpClient = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/core-inventory`;

    getDashboardMonitor(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        lotState?: LotDerivedState | '',
        sortField = 'expirationDate',
        sortOrder: 'asc' | 'desc' = 'asc',
    ): Observable<DashboardMonitorResponse> {
        let params = new HttpParams()
            .set('page', page)
            .set('limit', limit)
            .set('sortField', sortField)
            .set('sortOrder', sortOrder);

        if (Object.keys(where).length > 0) {
            params = params.set('where', JSON.stringify(where));
        }

        if (search?.trim()) {
            params = params.set('search', search.trim());
        }

        if (lotState) {
            params = params.set('lotState', lotState);
        }

        return this._httpClient.get<DashboardMonitorResponse>(
            `${this._apiUrl}/monitor`,
            { params },
        );
    }

    getSummary(): Observable<MonitorSummaryResponse[]> {
        return this._httpClient.get<MonitorSummaryResponse[]>(
            `${this._apiUrl}/summary`,
        );
    }

    auditExpiringStock(referenceDate?: string): Observable<AuditResult> {
        const payload = referenceDate ? { referenceDate } : {};
        return this._httpClient.post<AuditResult>(
            `${this._apiUrl}/audit`,
            payload,
        );
    }

    dispatchFirstExpiring(
        idProduct: string,
        requestedQuantity: number,
        notes?: string,
        idProductUnit?: string,
    ): Observable<DispatchResult> {
        return this._httpClient.post<DispatchResult>(
            `${this._apiUrl}/dispatch-fefo`,
            {
                idProduct,
                idProductUnit: idProductUnit || undefined,
                requestedQuantity,
                notes: notes?.trim() || undefined,
            },
        );
    }

    getMarketplaceOffers(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        sortField = 'discountPercentage',
        sortOrder: 'asc' | 'desc' = 'desc',
    ): Observable<MarketplaceOfferResponse> {
        let params = new HttpParams()
            .set('page', page)
            .set('limit', limit)
            .set('sortField', sortField)
            .set('sortOrder', sortOrder);

        if (Object.keys(where).length > 0) {
            params = params.set('where', JSON.stringify(where));
        }

        if (search?.trim()) {
            params = params.set('search', search.trim());
        }

        return this._httpClient.get<MarketplaceOfferResponse>(
            `${this._apiUrl}/marketplace`,
            { params },
        );
    }

    rescueOffer(
        idOffer: string,
        quantity: number,
        notes?: string,
    ): Observable<DispatchResult> {
        return this._httpClient.post<DispatchResult>(
            `${this._apiUrl}/marketplace/${idOffer}/rescue`,
            {
                quantity,
                notes: notes?.trim() || undefined,
            },
        );
    }

    updateOfferPickupWindow(
        idOffer: string,
        pickupStartTime: string,
        pickupEndTime: string,
    ): Observable<LiquidationOffer> {
        return this._httpClient.patch<LiquidationOffer>(
            `${this._apiUrl}/offers/${idOffer}/pickup-window`,
            {
                pickupStartTime,
                pickupEndTime,
            },
        );
    }

    getCompanyOffers(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        sortField = 'isActive',
        sortOrder: 'asc' | 'desc' = 'desc',
    ): Observable<MarketplaceOfferResponse> {
        let params = new HttpParams()
            .set('page', page)
            .set('limit', limit)
            .set('sortField', sortField)
            .set('sortOrder', sortOrder);

        if (Object.keys(where).length > 0) {
            params = params.set('where', JSON.stringify(where));
        }

        if (search?.trim()) {
            params = params.set('search', search.trim());
        }

        return this._httpClient.get<MarketplaceOfferResponse>(
            `${this._apiUrl}/offers`,
            { params },
        );
    }

    getCompanyOffersSummary(): Observable<MonitorSummaryResponse[]> {
        return this._httpClient.get<MonitorSummaryResponse[]>(
            `${this._apiUrl}/offers/summary`,
        );
    }

    publishCompanyOffer(payload: {
        idLot: string;
        discountPercentage: number;
        unitsAtRisk?: number;
        pickupStartTime?: string;
        pickupEndTime?: string;
    }): Observable<LiquidationOffer> {
        return this._httpClient.post<LiquidationOffer>(
            `${this._apiUrl}/offers`,
            payload,
        );
    }

    changeOfferStatus(
        idOffer: string,
        isActive: boolean,
    ): Observable<LiquidationOffer> {
        return this._httpClient.patch<LiquidationOffer>(
            `${this._apiUrl}/offers/${idOffer}/status`,
            { isActive },
        );
    }
}
