import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import type {
    Category,
    CategoryResponse,
} from '@/app/core/categories/category.types';
import { paginateAndFilter } from '@/app/core/utils/pagination.utils';
import { environment } from '@/environments/environment';

@Injectable({ providedIn: 'root' })
export class CategoriesService {
    private readonly _http = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/categories`;

    findAll(
        page = 1,
        limit = 10,
        where: { isActive?: boolean } = {},
        search = '',
    ): Observable<CategoryResponse> {
        return this._http.get<Category[]>(this._apiUrl).pipe(
            map((items) =>
                paginateAndFilter(
                    items,
                    page,
                    limit,
                    search,
                    (item, term) => item.name.toLowerCase().includes(term),
                    (item) =>
                        where.isActive === undefined ||
                        item.isActive === where.isActive,
                ),
            ),
        );
    }

    findById(id: string): Observable<Category> {
        return this._http.get<Category>(`${this._apiUrl}/${id}`);
    }

    create(payload: Partial<Category>): Observable<Category> {
        return this._http.post<Category>(this._apiUrl, payload);
    }

    update(id: string, payload: Partial<Category>): Observable<Category> {
        return this._http.patch<Category>(`${this._apiUrl}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<Category> {
        return this._http.patch<Category>(`${this._apiUrl}/${id}/status`, {
            isActive,
        });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._apiUrl}/${id}`);
    }
}
