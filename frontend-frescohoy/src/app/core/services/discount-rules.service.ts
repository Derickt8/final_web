import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import type {
    DiscountRule,
    DiscountRuleResponse,
} from '@/app/core/discount-rules/discount-rule.types';
import { paginateAndFilter } from '@/app/core/utils/pagination.utils';
import { environment } from '@/environments/environment';

@Injectable({ providedIn: 'root' })
export class DiscountRulesService {
    private readonly _http = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/discount-rules`;

    findAll(
        page = 1,
        limit = 10,
        where: { isActive?: boolean } = {},
        search = '',
    ): Observable<DiscountRuleResponse> {
        return this._http.get<DiscountRule[]>(this._apiUrl).pipe(
            map((items) =>
                paginateAndFilter(
                    items,
                    page,
                    limit,
                    search,
                    (item, term) =>
                        item.name.toLowerCase().includes(term) ||
                        (item.category?.name.toLowerCase().includes(term) ??
                            false) ||
                        (item.unit?.name.toLowerCase().includes(term) ??
                            false) ||
                        (item.paymentMethod?.name
                            .toLowerCase()
                            .includes(term) ?? false),
                    (item) =>
                        where.isActive === undefined ||
                        item.isActive === where.isActive,
                ),
            ),
        );
    }

    findById(id: string): Observable<DiscountRule> {
        return this._http.get<DiscountRule>(`${this._apiUrl}/${id}`);
    }

    create(payload: Partial<DiscountRule>): Observable<DiscountRule> {
        return this._http.post<DiscountRule>(this._apiUrl, payload);
    }

    update(
        id: string,
        payload: Partial<DiscountRule>,
    ): Observable<DiscountRule> {
        return this._http.patch<DiscountRule>(`${this._apiUrl}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<DiscountRule> {
        return this._http.patch<DiscountRule>(`${this._apiUrl}/${id}/status`, {
            isActive,
        });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._apiUrl}/${id}`);
    }
}
