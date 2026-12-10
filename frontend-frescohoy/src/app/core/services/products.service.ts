import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import type {
    Product,
    ProductResponse,
} from '@/app/core/products/product.types';
import { paginateAndFilter } from '@/app/core/utils/pagination.utils';
import { environment } from '@/environments/environment';

@Injectable({ providedIn: 'root' })
export class ProductsService {
    private readonly _http = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/products`;

    findAll(
        page = 1,
        limit = 10,
        where: { isActive?: boolean } = {},
        search = '',
    ): Observable<ProductResponse> {
        return this._http.get<Product[]>(this._apiUrl).pipe(
            map((items) =>
                paginateAndFilter(
                    items,
                    page,
                    limit,
                    search,
                    (item, term) =>
                        item.name.toLowerCase().includes(term) ||
                        item.category.name.toLowerCase().includes(term) ||
                        item.unit.name.toLowerCase().includes(term),
                    (item) =>
                        where.isActive === undefined ||
                        item.isActive === where.isActive,
                ),
            ),
        );
    }

    findById(id: string): Observable<Product> {
        return this._http.get<Product>(`${this._apiUrl}/${id}`);
    }

    create(payload: Partial<Product>): Observable<Product> {
        return this._http.post<Product>(this._apiUrl, payload);
    }

    update(id: string, payload: Partial<Product>): Observable<Product> {
        return this._http.patch<Product>(`${this._apiUrl}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<Product> {
        return this._http.patch<Product>(`${this._apiUrl}/${id}/status`, {
            isActive,
        });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._apiUrl}/${id}`);
    }
}
