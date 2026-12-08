import type { Observable } from 'rxjs';
import { DatePipe, DecimalPipe, NgClass } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    EMPTY,
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    firstValueFrom,
    merge,
    switchMap,
    throwError,
    timeout,
} from 'rxjs';
import type {
    DispatchResult,
    MarketplaceOfferResponse,
} from '@/app/core/inventory/expiration-core-service/expiration-core.types';
import type { LiquidationOffer } from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import type { CustomSelectOption } from '@/app/core/utils/index.type';
import { ExpirationCoreService } from '@/app/core/inventory/expiration-core-service/expiration-core.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-marketplace-offers',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DatePipe,
        DecimalPipe,
        NgClass,
        ReactiveFormsModule,
        MatButtonModule,
        MatIconModule,
        SearchCustomComponent,
        CustomSelectComponent,
        PaginatorComponent,
    ],
    templateUrl: './list-marketplace-offers.html',
})
export default class ListMarketplaceOffersComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _spinner = inject(NgxSpinnerService);
    private readonly _expirationCoreService = inject(ExpirationCoreService);

    protected readonly isLoadingMarketplace = signal(false);
    protected readonly isRescuingOfferId = signal<string | null>(null);
    protected readonly pageIndexMarketplace = signal(1);
    protected readonly pageSizeMarketplace = signal(10);
    protected readonly totalRecordsMarketplace = signal(0);
    protected readonly marketplaceOffers = signal<LiquidationOffer[]>([]);
    protected readonly selectedQuantitiesMarketplace = signal<
        Record<string, number>
    >({});

    protected readonly searchMarketplaceControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterMarketplaceForm = new FormGroup({
        discountPercentage: new FormControl<number | ''>('', {
            nonNullable: true,
        }),
    });

    protected readonly discountOptionsMarketplace: CustomSelectOption[] = [
        { value: 60, label: 'Último día (-60%)' },
        { value: 45, label: 'Alta urgencia (-45%)' },
        { value: 30, label: 'Pronta caducidad (-30%)' },
    ];

    ngOnInit(): void {
        this.loadInitialMarketplaceOffers();
        this.loadMarketplaceSearchValues();
    }

    protected getOfferQuantity(offerId: string): number {
        return this.selectedQuantitiesMarketplace()[offerId] ?? 1;
    }

    protected updateOfferQuantity(
        offer: LiquidationOffer,
        deltaOrExact: number,
        isAbsolute = false,
    ): void {
        const maxStock = Math.max(1, offer.lot?.currentStock ?? 1);
        const current = this.getOfferQuantity(offer.id);
        const rawNext = isAbsolute ? deltaOrExact : current + deltaOrExact;
        const clamped = Math.min(maxStock, Math.max(1, Math.trunc(rawNext)));
        this.selectedQuantitiesMarketplace.update((prev) => ({
            ...prev,
            [offer.id]: clamped,
        }));
    }

    protected async rescueMarketplaceOffer(offer: LiquidationOffer): Promise<void> {
        const quantity = this.getOfferQuantity(offer.id);
        const maxStock = offer.lot?.currentStock ?? 0;
        if (quantity < 1 || quantity > maxStock) {
            void SwalAlertService.showWarning(
                `Stock disponible limitado a ${maxStock} unidad(es) en esta oferta.`,
            );
            return;
        }

        const productName = offer.lot?.product?.name ?? 'Producto en Oferta';
        const totalEstimate = (Number(offer.offerPrice) * quantity).toFixed(2);
        const confirmed = await SwalAlertService.confirm(
            'Confirmar Compra',
            `¿Deseas comprar ${quantity} unidad(es) de "${productName}" por $${totalEstimate}?`,
            'Sí, comprar ahora',
            'Cancelar',
            'question',
        );
        if (!confirmed) {
            return;
        }

        this.isRescuingOfferId.set(offer.id);
        this._spinner.show();
        try {
            const receipt = await firstValueFrom(
                this.rescueMarketplaceOffer$(offer.id, quantity).pipe(
                    timeout(15000),
                    catchError((error: HttpErrorResponse) => {
                        void SwalAlertService.showError(
                            ErrorUtils.getErrorMessage(error),
                        );
                        return throwError(() => error);
                    }),
                    finalize(() => {
                        this._spinner.hide();
                    }),
                ),
            );
            await SwalAlertService.showSuccess(
                `Compraste ${receipt.requestedQuantity} ${receipt.unitMeasure} de ${receipt.productName}. Total pagado: $${receipt.totalAmount} (ahorro: $${receipt.savedAmount}).`,
                'Compra Confirmada',
            );
            this.fetchMarketplacePage();
        } finally {
            this.isRescuingOfferId.set(null);
        }
    }

    protected getDiscountBadgeClass(discountPercentage: number): string {
        if (discountPercentage >= 60) {
            return 'bg-rose-600 text-white';
        }
        if (discountPercentage >= 45) {
            return 'bg-amber-500 text-white';
        }
        return 'bg-emerald-600 text-white';
    }

    protected handleMarketplacePageChange(page: number): void {
        this.pageIndexMarketplace.set(page);
        this.fetchMarketplacePage();
    }

    protected handleMarketplacePageSizeChange(limit: number): void {
        this.pageSizeMarketplace.set(limit);
        this.pageIndexMarketplace.set(1);
        this.fetchMarketplacePage();
    }

    protected clearMarketplaceFilters(): void {
        this.searchMarketplaceControl.setValue('');
        this.filterMarketplaceForm.controls.discountPercentage.setValue('');
    }

    private loadInitialMarketplaceOffers(): void {
        this.pageIndexMarketplace.set(1);
        this.fetchMarketplacePage();
    }

    private loadMarketplaceSearchValues(): void {
        merge(
            this.searchMarketplaceControl.valueChanges.pipe(
                debounceTime(350),
                distinctUntilChanged(),
            ),
            this.filterMarketplaceForm.valueChanges.pipe(debounceTime(150)),
        )
            .pipe(
                switchMap(() => {
                    this.isLoadingMarketplace.set(true);
                    this.pageIndexMarketplace.set(1);
                    return this.loadMarketplaceOffers$().pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingMarketplace.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.applyMarketplaceResponse(response);
                },
            });
    }

    private fetchMarketplacePage(): void {
        this.isLoadingMarketplace.set(true);
        this.loadMarketplaceOffers$()
            .pipe(
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingMarketplace.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.applyMarketplaceResponse(response);
                },
            });
    }

    private applyMarketplaceResponse(response: MarketplaceOfferResponse): void {
        this.marketplaceOffers.set(response.data);
        this.totalRecordsMarketplace.set(response.total);
    }

    private loadMarketplaceOffers$(): Observable<MarketplaceOfferResponse> {
        const discount =
            this.filterMarketplaceForm.controls.discountPercentage.value;
        const where = discount ? { discountPercentage: discount } : {};
        return this._expirationCoreService.getMarketplaceOffers(
            this.pageIndexMarketplace(),
            this.pageSizeMarketplace(),
            where,
            this.searchMarketplaceControl.value,
            'discountPercentage',
            'desc',
        );
    }

    private rescueMarketplaceOffer$(
        idOffer: string,
        quantity: number,
    ): Observable<DispatchResult> {
        return this._expirationCoreService.rescueOffer(idOffer, quantity);
    }
}
