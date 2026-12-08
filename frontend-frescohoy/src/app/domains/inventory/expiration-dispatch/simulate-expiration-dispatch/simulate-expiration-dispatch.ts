import type { Observable } from 'rxjs';
import { DatePipe, DecimalPipe, NgClass } from '@angular/common';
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
    maxLength,
    min,
    required,
    submit,
    validate,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    EMPTY,
    Subject,
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    firstValueFrom,
    of,
    switchMap,
    throwError,
    timeout,
} from 'rxjs';
import type { DispatchResult } from '@/app/core/inventory/expiration-core-service/expiration-core.types';
import type {
    Product,
    ProductResponse,
} from '@/app/core/inventory/product-service/product.types';
import type { ProductUnit } from '@/app/core/inventory/product-unit-service/product-unit.types';
import type {
    CustomSelectOption,
    CustomSelectValue,
} from '@/app/core/utils/index.type';
import { SessionService } from '@/app/core/auth/session.service';
import { ExpirationCoreService } from '@/app/core/inventory/expiration-core-service/expiration-core.service';
import { ProductService } from '@/app/core/inventory/product-service/product.service';
import { ProductUnitService } from '@/app/core/inventory/product-unit-service/product-unit.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-simulate-expiration-dispatch',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DatePipe,
        DecimalPipe,
        NgClass,
        MatButtonModule,
        MatIconModule,
        FormField,
        CustomSelectComponent,
    ],
    templateUrl: './simulate-expiration-dispatch.html',
})
export default class SimulateExpirationDispatchComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _activatedRoute = inject(ActivatedRoute);
    private readonly _sessionService = inject(SessionService);
    private readonly _productService = inject(ProductService);
    private readonly _productUnitService = inject(ProductUnitService);
    private readonly _expirationCoreService = inject(ExpirationCoreService);
    private readonly _spinner = inject(NgxSpinnerService);

    protected readonly isSubmittingDispatch = signal(false);
    protected readonly isLoadingProductsDispatch = signal(false);
    protected readonly isLoadingUnitsDispatch = signal(false);
    protected readonly pageIndexProductsDispatch = signal(1);
    protected readonly pageSizeProductsDispatch = signal(10);
    protected readonly productOptionsDispatch = signal<CustomSelectOption[]>([]);
    protected readonly productUnitsCatalogDispatch = signal<ProductUnit[]>([]);
    protected readonly productUnitOptionsDispatch = signal<
        CustomSelectOption[]
    >([]);
    protected readonly lastDispatchResult = signal<DispatchResult | null>(null);
    private readonly productSearchSubjectDispatch = new Subject<string>();

    protected readonly dispatchFormModel = signal({
        idProduct: '',
        idProductUnit: '',
        requestedQuantity: 1,
        notes: '',
    });

    protected readonly selectedUnitDispatch = computed(() => {
        const idUnit = this.dispatchFormModel().idProductUnit;
        return (
            this.productUnitsCatalogDispatch().find(
                (item) => item.id === idUnit,
            ) ?? null
        );
    });

    protected readonly computedBaseUnitsDispatch = computed(() => {
        const qty = Math.max(
            0,
            Math.trunc(Number(this.dispatchFormModel().requestedQuantity || 0)),
        );
        const factor = this.selectedUnitDispatch()?.conversionFactor ?? 1;
        return qty * factor;
    });

    protected readonly dispatchForm = form(
        this.dispatchFormModel,
        (formField) => {
            required(formField.idProduct, {
                message: 'Debe seleccionar un producto',
            });
            min(formField.requestedQuantity, 1, {
                message: 'La cantidad debe ser al menos 1',
            });
            validate(formField.requestedQuantity, ({ value }) => {
                if (!Number.isInteger(Number(value()))) {
                    return {
                        kind: 'integer',
                        message:
                            'La cantidad debe ser un número entero exacto (sin fracciones)',
                    };
                }
                return null;
            });
            maxLength(formField.notes, 500, {
                message: 'Máximo 500 caracteres',
            });
        },
    );

    ngOnInit(): void {
        this.setupProductSearchSubscriptionDispatch();
        this.loadInitialProductsDispatch();
    }

    protected onProductSearchDispatch(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.productSearchSubjectDispatch.next(trimmed);
        }
    }

    protected onProductSelectedDispatch(value: CustomSelectValue): void {
        if (typeof value !== 'string' || !value) {
            this.productUnitsCatalogDispatch.set([]);
            this.productUnitOptionsDispatch.set([]);
            this.dispatchFormModel.update((current) => ({
                ...current,
                idProductUnit: '',
            }));
            return;
        }
        this.loadSaleUnitsForDispatch(value);
    }

    protected executeDispatch(event: Event): void {
        event.preventDefault();
        void submit(this.dispatchForm, async () => {
            const companyId = this._sessionService.companyId;
            if (!companyId) {
                return;
            }
            this.isSubmittingDispatch.set(true);
            this._spinner.show();
            try {
                const payload = this.dispatchFormModel();
                const receipt = await firstValueFrom(
                    this.dispatchFirstExpiring$(
                        payload.idProduct,
                        Math.trunc(Number(payload.requestedQuantity)),
                        payload.notes,
                        payload.idProductUnit || undefined,
                    ).pipe(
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
                this.lastDispatchResult.set(receipt);
                await SwalAlertService.showSuccess(
                    `Salida registrada automáticamente sobre ${receipt.breakdown.length} lote(s). Total: $${receipt.totalAmount}.`,
                );
            } finally {
                this.isSubmittingDispatch.set(false);
            }
        });
    }

    private loadSaleUnitsForDispatch(idProduct: string): void {
        this.isLoadingUnitsDispatch.set(true);
        this.loadProductUnitsByProduct$(idProduct)
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingUnitsDispatch.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((units) => {
                const saleUnits = units.filter((u) => u.isSaleUnit);
                this.productUnitsCatalogDispatch.set(saleUnits);
                this.productUnitOptionsDispatch.set(
                    saleUnits
                        .filter((u): u is ProductUnit & { id: string } => !!u.id)
                        .map((u) => ({
                            value: u.id,
                            label: u.isBaseUnit
                                ? `${u.name} (Base · 1 ud)`
                                : `${u.name} (${u.conversionFactor} uds base)`,
                        })),
                );
                const defaultUnit =
                    saleUnits.find((u) => u.isBaseUnit) ?? saleUnits[0];
                this.dispatchFormModel.update((current) => ({
                    ...current,
                    idProductUnit: defaultUnit?.id ?? '',
                }));
            });
    }

    private loadInitialProductsDispatch(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.productOptionsDispatch.set([]);
            return;
        }
        const preselectedIdProduct =
            this._activatedRoute.snapshot.queryParamMap.get('idProduct') ?? '';
        this.isLoadingProductsDispatch.set(true);
        this.pageIndexProductsDispatch.set(1);
        this.loadProductsDispatch$(companyId, '')
            .pipe(
                finalize(() => {
                    this.isLoadingProductsDispatch.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.applyProductOptionsDispatch(
                        response.data,
                        preselectedIdProduct,
                    );
                },
            });
    }

    private setupProductSearchSubscriptionDispatch(): void {
        this.productSearchSubjectDispatch
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.productOptionsDispatch.set([]);
                        return of({
                            data: [],
                            total: 0,
                            page: 1,
                            limit: 10,
                        } as ProductResponse);
                    }
                    this.isLoadingProductsDispatch.set(true);
                    this.pageIndexProductsDispatch.set(1);
                    return this.loadProductsDispatch$(companyId, searchTerm).pipe(
                        finalize(() => {
                            this.isLoadingProductsDispatch.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.applyProductOptionsDispatch(response.data, '');
                },
            });
    }

    private applyProductOptionsDispatch(
        products: Product[],
        preselectedIdProduct: string,
    ): void {
        const mapped = products
            .filter((item): item is Product & { id: string } => !!item.id)
            .map((item) => ({
                value: item.id,
                label: `${item.code} · ${item.name}`,
            }));
        this.productOptionsDispatch.set(mapped);

        if (preselectedIdProduct) {
            const existsInPage = mapped.some(
                (item) => item.value === preselectedIdProduct,
            );
            if (existsInPage) {
                this.dispatchFormModel.update((current) => ({
                    ...current,
                    idProduct: preselectedIdProduct,
                }));
                this.loadSaleUnitsForDispatch(preselectedIdProduct);
            } else {
                this.loadSingleProductDispatch$(preselectedIdProduct)
                    .pipe(takeUntilDestroyed(this._destroyRef))
                    .subscribe({
                        next: (product) => {
                            if (product.id) {
                                this.productOptionsDispatch.update((current) => [
                                    {
                                        value: product.id!,
                                        label: `${product.code} · ${product.name}`,
                                    },
                                    ...current,
                                ]);
                                this.dispatchFormModel.update((current) => ({
                                    ...current,
                                    idProduct: product.id!,
                                }));
                                this.loadSaleUnitsForDispatch(product.id);
                            }
                        },
                    });
            }
        }
    }

    private loadProductsDispatch$(
        companyId: string,
        searchTerm: string,
    ): Observable<ProductResponse> {
        return this._productService.findAll(
            this.pageIndexProductsDispatch(),
            this.pageSizeProductsDispatch(),
            { idCompany: companyId, isActive: true },
            searchTerm,
            'name',
            'asc',
        );
    }

    private loadSingleProductDispatch$(idProduct: string): Observable<Product> {
        return this._productService.findOne(idProduct);
    }

    private loadProductUnitsByProduct$(
        idProduct: string,
    ): Observable<ProductUnit[]> {
        return this._productUnitService.findByProduct(idProduct);
    }

    private dispatchFirstExpiring$(
        idProduct: string,
        requestedQuantity: number,
        notes?: string,
        idProductUnit?: string,
    ): Observable<DispatchResult> {
        return this._expirationCoreService.dispatchFirstExpiring(
            idProduct,
            requestedQuantity,
            notes,
            idProductUnit,
        );
    }
}
