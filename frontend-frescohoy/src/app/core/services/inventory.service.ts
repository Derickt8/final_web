import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import type {
    InventoryItem,
    InventoryResponse,
} from '@/app/core/inventory/inventory.types';
import { paginateAndFilter } from '@/app/core/utils/pagination.utils';
import { environment } from '@/environments/environment';

@Injectable({ providedIn: 'root' })
export class InventoryService {
    private readonly _http = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/inventory`;

    findAll(
        page = 1,
        limit = 10,
        where: { onlyAvailable?: boolean } = {},
        search = '',
    ): Observable<InventoryResponse> {
        return this._http.get<InventoryItem[]>(this._apiUrl).pipe(
            map((items) =>
                paginateAndFilter(
                    items,
                    page,
                    limit,
                    search,
                    (item, term) =>
                        item.product.name.toLowerCase().includes(term) ||
                        item.product.category.name
                            .toLowerCase()
                            .includes(term) ||
                        item.product.unit.name.toLowerCase().includes(term),
                    (item) =>
                        !where.onlyAvailable ||
                        (item.stock > 0 && item.product.isActive),
                ),
            ),
        );
    }

    findById(id: string): Observable<InventoryItem> {
        return this._http.get<InventoryItem>(`${this._apiUrl}/${id}`);
    }

    create(payload: Partial<InventoryItem>): Observable<InventoryItem> {
        return this._http.post<InventoryItem>(this._apiUrl, payload);
    }

    update(
        id: string,
        payload: Partial<InventoryItem>,
    ): Observable<InventoryItem> {
        return this._http.patch<InventoryItem>(
            `${this._apiUrl}/${id}`,
            payload,
        );
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._apiUrl}/${id}`);
    }
}
