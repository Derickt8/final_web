import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Category } from '@/app/core/services/categories.service';
import type { Unit } from '@/app/core/services/units.service';
import { environment } from '@/environments/environment';

export type Product = {
    id: string;
    name: string;
    description: string | null;
    price: string;
    isPerishable: boolean;
    categoryId: string;
    unitId: string;
    category: Category;
    unit: Unit;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type ProductPayload = {
    name: string;
    description?: string;
    price: number;
    isPerishable: boolean;
    categoryId: string;
    unitId: string;
};

@Injectable({ providedIn: 'root' })
export class ProductsService {
    private readonly _http = inject(HttpClient);
    private readonly _url = `${environment.serviceInventory}/products`;

    getAll(): Observable<Product[]> {
        return this._http.get<Product[]>(this._url);
    }

    create(payload: ProductPayload): Observable<Product> {
        return this._http.post<Product>(this._url, payload);
    }

    update(id: string, payload: ProductPayload): Observable<Product> {
        return this._http.patch<Product>(`${this._url}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<Product> {
        return this._http.patch<Product>(`${this._url}/${id}/status`, {
            isActive,
        });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._url}/${id}`);
    }
}
