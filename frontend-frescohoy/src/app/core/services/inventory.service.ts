import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Product } from '@/app/core/services/products.service';
import { environment } from '@/environments/environment';

export type InventoryItem = {
    id: string;
    productId: string;
    product: Product;
    stock: number;
    expirationDate: string | null;
    daysToExpire: number | null;
    createdAt: string;
    updatedAt: string;
};

export type InventoryPayload = {
    productId: string;
    stock: number;
    expirationDate?: string | null;
};

@Injectable({ providedIn: 'root' })
export class InventoryService {
    private readonly _http = inject(HttpClient);
    private readonly _url = `${environment.serviceInventory}/inventory`;

    getAll(): Observable<InventoryItem[]> {
        return this._http.get<InventoryItem[]>(this._url);
    }

    create(payload: InventoryPayload): Observable<InventoryItem> {
        return this._http.post<InventoryItem>(this._url, payload);
    }

    update(id: string, payload: InventoryPayload): Observable<InventoryItem> {
        return this._http.patch<InventoryItem>(`${this._url}/${id}`, payload);
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._url}/${id}`);
    }
}
