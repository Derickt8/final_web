import type { Observable } from 'rxjs';
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@/environments/environment';
import type {
    InventoryMovement,
    InventoryMovementResponse,
    OfferOrderSummaryResponse,
} from './inventory-movement.types';

@Injectable({
    providedIn: 'root',
})
export class InventoryMovementService {
    private readonly _httpClient = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/inventory-movements`;

    findAll(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        sortField = 'movementDate',
        sortOrder: 'asc' | 'desc' = 'desc',
    ): Observable<InventoryMovementResponse> {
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

        return this._httpClient.get<InventoryMovementResponse>(this._apiUrl, {
            params,
        });
    }

    findMyRescues(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        sortField = 'movementDate',
        sortOrder: 'asc' | 'desc' = 'desc',
    ): Observable<InventoryMovementResponse> {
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

        return this._httpClient.get<InventoryMovementResponse>(
            `${this._apiUrl}/my-rescues`,
            { params },
        );
    }

    findCompanyOfferOrders(
        page = 1,
        limit = 10,
        search?: string,
        sortField = 'movementDate',
        sortOrder: 'asc' | 'desc' = 'desc',
    ): Observable<InventoryMovementResponse> {
        let params = new HttpParams()
            .set('page', page)
            .set('limit', limit)
            .set('sortField', sortField)
            .set('sortOrder', sortOrder);

        if (search?.trim()) {
            params = params.set('search', search.trim());
        }

        return this._httpClient.get<InventoryMovementResponse>(
            `${this._apiUrl}/offer-orders`,
            { params },
        );
    }

    getOfferOrdersSummary(): Observable<OfferOrderSummaryResponse[]> {
        return this._httpClient.get<OfferOrderSummaryResponse[]>(
            `${this._apiUrl}/offer-orders/summary`,
        );
    }

    findByLot(idLot: string): Observable<InventoryMovement[]> {
        return this._httpClient.get<InventoryMovement[]>(
            `${this._apiUrl}/lot/${idLot}`,
        );
    }
}
