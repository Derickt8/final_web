import type { Observable } from 'rxjs';
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@/environments/environment';
import type { InventoryLot, InventoryLotResponse } from './inventory-lot.types';

@Injectable({
    providedIn: 'root',
})
export class InventoryLotService {
    private readonly _httpClient = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/inventory-lots`;

    findAll(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        sortField = 'expirationDate',
        sortOrder: 'asc' | 'desc' = 'asc',
    ): Observable<InventoryLotResponse> {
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

        return this._httpClient.get<InventoryLotResponse>(this._apiUrl, {
            params,
        });
    }

    findOne(id: string): Observable<InventoryLot> {
        return this._httpClient.get<InventoryLot>(`${this._apiUrl}/${id}`);
    }

    create(
        data: Pick<
            InventoryLot,
            | 'idProduct'
            | 'idProductUnit'
            | 'supplierName'
            | 'lotCode'
            | 'initialQuantity'
            | 'unitCost'
            | 'basePrice'
            | 'entryDate'
            | 'expirationDate'
        >,
    ): Observable<InventoryLot> {
        return this._httpClient.post<InventoryLot>(this._apiUrl, data);
    }

    update(id: string, data: Partial<InventoryLot>): Observable<InventoryLot> {
        return this._httpClient.patch<InventoryLot>(`${this._apiUrl}/${id}`, data);
    }

    blockExpiredLot(id: string): Observable<InventoryLot> {
        return this._httpClient.patch<InventoryLot>(
            `${this._apiUrl}/${id}/block`,
            {},
        );
    }
}
