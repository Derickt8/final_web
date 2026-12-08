import type { Observable } from 'rxjs';
import { DecimalPipe } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    form,
    FormField,
    max,
    min,
    required,
    submit,
    validate,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    EMPTY,
    Subject,
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    firstValueFrom,
    switchMap,
    throwError,
    timeout,
} from 'rxjs';
import type { DashboardMonitorResponse } from '@/app/core/inventory/expiration-core-service/expiration-core.types';
import type {
    InventoryLot,
    LiquidationOffer,
} from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import type { CustomSelectOption } from '@/app/core/utils/index.type';
import { SessionService } from '@/app/core/auth/session.service';
import { ExpirationCoreService } from '@/app/core/inventory/expiration-core-service/expiration-core.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-publish-offer-modal',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DecimalPipe,
        MatButtonModule,
        MatIconModule,
        FormField,
        CustomSelectComponent,
    ],
    templateUrl: './publish-offer-modal.html',
})
export class PublishOfferModalComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _dialogRef = inject(
        MatDialogRef<PublishOfferModalComponent>,
        { optional: true },
    );
    private readonly _sessionService = inject(SessionService);
    private readonly _expirationCoreService = inject(ExpirationCoreService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly preselectedLotData = inject<InventoryLot | null>(
        MAT_DIALOG_DATA,
        { optional: true },
    );

    protected readonly isSubmittingOffer = signal(false);
    protected readonly isLoadingLotsOffer = signal(false);
    protected readonly pageIndexLotsOffer = signal(1);
    protected readonly pageSizeLotsOffer = signal(10);
    protected readonly eligibleLotsCatalog = signal<InventoryLot[]>([]);
    protected readonly lotOptionsOffer = signal<CustomSelectOption[]>([]);
    private readonly lotSearchSubjectOffer = new Subject<string>();

    protected readonly publishOfferModel = signal({
        idLot: this.preselectedLotData?.id ?? '',
        discountPercentage:
            this.preselectedLotData?.liquidationOffer?.discountPercentage ?? 30,
        unitsAtRisk:
            this.preselectedLotData?.liquidationOffer?.unitsAtRisk ??
            this.preselectedLotData?.currentStock ??
            1,
        pickupStartTime: this.getDefaultTimeInput(
            this.preselectedLotData?.liquidationOffer?.pickupStartTime,
            '16:00',
        ),
        pickupEndTime: this.getDefaultTimeInput(
            this.preselectedLotData?.liquidationOffer?.pickupEndTime,
            '21:00',
        ),
    });

    protected readonly selectedLotOffer = computed(() => {
        const idLot = this.publishOfferModel().idLot;
        return (
            this.eligibleLotsCatalog().find((lot) => lot.id === idLot) ??
            this.preselectedLotData
        );
    });

    protected readonly calculatedOfferPrice = computed(() => {
        const basePrice = Number(this.selectedLotOffer()?.basePrice ?? 0);
        const discount = Number(this.publishOfferModel().discountPercentage || 0);
        if (!Number.isFinite(basePrice) || basePrice <= 0) {
            return 0;
        }
        return Number((basePrice * ((100 - discount) / 100)).toFixed(2));
    });

    protected readonly publishOfferForm = form(
        this.publishOfferModel,
        (formField) => {
            required(formField.idLot, {
                message: 'Debe seleccionar un lote disponible',
            });
            min(formField.discountPercentage, 5, {
                message: 'El descuento mínimo es 5%',
            });
            max(formField.discountPercentage, 90, {
                message: 'El descuento máximo es 90%',
            });
            min(formField.unitsAtRisk, 1, {
                message: 'Debe publicar al menos 1 unidad',
            });
            validate(formField.unitsAtRisk, ({ value }) => {
                const maxStock = this.selectedLotOffer()?.currentStock;
                const numeric = Number(value());
                if (!Number.isInteger(numeric)) {
                    return {
                        kind: 'integer',
                        message: 'Debe ingresar una cantidad entera exacta',
                    };
                }
                if (typeof maxStock === 'number' && numeric > maxStock) {
                    return {
                        kind: 'maxStock',
                        message: `El stock disponible del lote es ${maxStock} unidades`,
                    };
                }
                return null;
            });
        },
    );

    ngOnInit(): void {
        if (this.preselectedLotData?.id) {
            this.eligibleLotsCatalog.set([this.preselectedLotData]);
        }
        this.setupLotSearchSubscriptionOffer();
        this.loadInitialEligibleLotsOffer();
    }

    protected onLotSearchOffer(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.lotSearchSubjectOffer.next(trimmed);
        }
    }

    protected onLotSelectedOffer(value: unknown): void {
        if (typeof value !== 'string' || !value) {
            return;
        }
        const matched = this.eligibleLotsCatalog().find(
            (lot) => lot.id === value,
        );
        if (matched) {
            this.publishOfferModel.update((current) => ({
                ...current,
                unitsAtRisk:
                    matched.liquidationOffer?.unitsAtRisk ??
                    matched.currentStock ??
                    1,
                discountPercentage:
                    matched.liquidationOffer?.discountPercentage ??
                    current.discountPercentage,
            }));
        }
    }

    protected setPresetDiscountOffer(discount: number): void {
        this.publishOfferModel.update((current) => ({
            ...current,
            discountPercentage: discount,
        }));
    }

    protected savePublishOffer(event: Event): void {
        event.preventDefault();
        if (this.isSubmittingOffer()) {
            return;
        }
        void submit(this.publishOfferForm, async () => {
            const raw = this.publishOfferModel();
            const pickupStartIso = this.combineTodayWithTime(
                raw.pickupStartTime,
            );
            const pickupEndIso = this.combineTodayWithTime(raw.pickupEndTime);

            this.isSubmittingOffer.set(true);
            this._spinner.show();
            try {
                const publishedOffer = await firstValueFrom(
                    this.publishOffer$({
                        idLot: raw.idLot,
                        discountPercentage: Math.trunc(
                            Number(raw.discountPercentage),
                        ),
                        unitsAtRisk: Math.trunc(Number(raw.unitsAtRisk)),
                        pickupStartTime: pickupStartIso,
                        pickupEndTime: pickupEndIso,
                    }).pipe(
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
                    `Oferta publicada en la tienda con -${publishedOffer.discountPercentage}% ($${Number(publishedOffer.offerPrice).toFixed(2)}). Los clientes ya pueden comprarla.`,
                    'Oferta Publicada',
                );
                this._dialogRef?.close(publishedOffer);
            } finally {
                this.isSubmittingOffer.set(false);
            }
        });
    }

    protected closePublishOfferModal(): void {
        this._dialogRef?.close();
    }

    private loadInitialEligibleLotsOffer(): void {
        if (!this._sessionService.companyId) {
            this.lotOptionsOffer.set([]);
            return;
        }
        this.isLoadingLotsOffer.set(true);
        this.pageIndexLotsOffer.set(1);
        this.loadLotsOffer$('')
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingLotsOffer.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyEligibleLots(response.data);
            });
    }

    private setupLotSearchSubscriptionOffer(): void {
        this.lotSearchSubjectOffer
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    if (!this._sessionService.companyId) {
                        this.lotOptionsOffer.set([]);
                        return EMPTY;
                    }
                    this.isLoadingLotsOffer.set(true);
                    this.pageIndexLotsOffer.set(1);
                    return this.loadLotsOffer$(searchTerm).pipe(
                        catchError(() => EMPTY),
                        finalize(() => {
                            this.isLoadingLotsOffer.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyEligibleLots(response.data);
            });
    }

    private applyEligibleLots(lots: InventoryLot[]): void {
        const eligible = lots.filter(
            (lot) =>
                !lot.isBlocked &&
                (lot.currentStock ?? 0) > 0 &&
                (!lot.expirationDate || (lot.daysRemaining ?? 1) > 0),
        );
        if (
            this.preselectedLotData?.id &&
            !eligible.some((lot) => lot.id === this.preselectedLotData?.id)
        ) {
            eligible.unshift(this.preselectedLotData);
        }
        this.eligibleLotsCatalog.set(eligible);
        this.lotOptionsOffer.set(
            eligible
                .filter((lot): lot is InventoryLot & { id: string } => !!lot.id)
                .map((lot) => ({
                    value: lot.id,
                    label: `${lot.lotCode} · ${lot.product?.name ?? ''} (Stock: ${lot.currentStock ?? 0})`,
                })),
        );
    }

    private getDefaultTimeInput(
        isoValue: string | undefined,
        fallbackHm: string,
    ): string {
        if (!isoValue) {
            return fallbackHm;
        }
        const date = new Date(isoValue);
        if (Number.isNaN(date.getTime())) {
            return fallbackHm;
        }
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    }

    private combineTodayWithTime(hm: string): string {
        const [hourStr, minStr] = hm.split(':');
        const date = new Date();
        date.setHours(Number(hourStr) || 16, Number(minStr) || 0, 0, 0);
        return date.toISOString();
    }

    private loadLotsOffer$(
        searchTerm: string,
    ): Observable<DashboardMonitorResponse> {
        return this._expirationCoreService.getDashboardMonitor(
            this.pageIndexLotsOffer(),
            this.pageSizeLotsOffer(),
            {},
            searchTerm,
            '',
            'expirationDate',
            'asc',
        );
    }

    private publishOffer$(payload: {
        idLot: string;
        discountPercentage: number;
        unitsAtRisk?: number;
        pickupStartTime?: string;
        pickupEndTime?: string;
    }): Observable<LiquidationOffer> {
        return this._expirationCoreService.publishCompanyOffer(payload);
    }
}
