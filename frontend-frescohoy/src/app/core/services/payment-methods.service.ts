import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@/environments/environment';

export type PaymentMethod = {
    id: string;
    name: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type PaymentMethodPayload = {
    name: string;
};

@Injectable({ providedIn: 'root' })
export class PaymentMethodsService {
    private readonly _http = inject(HttpClient);
    private readonly _url = `${environment.serviceInventory}/payment-methods`;

    getAll(): Observable<PaymentMethod[]> {
        return this._http.get<PaymentMethod[]>(this._url);
    }

    create(payload: PaymentMethodPayload): Observable<PaymentMethod> {
        return this._http.post<PaymentMethod>(this._url, payload);
    }

    update(
        id: string,
        payload: PaymentMethodPayload,
    ): Observable<PaymentMethod> {
        return this._http.patch<PaymentMethod>(`${this._url}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<PaymentMethod> {
        return this._http.patch<PaymentMethod>(`${this._url}/${id}/status`, {
            isActive,
        });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._url}/${id}`);
    }
}
