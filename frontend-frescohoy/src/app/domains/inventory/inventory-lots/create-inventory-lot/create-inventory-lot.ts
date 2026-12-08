import type { Observable } from 'rxjs';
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
import { MatDialogRef } from '@angular/material/dialog';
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
    of,
    switchMap,
    throwError,
    timeout,
} from 'rxjs';
import type { InventoryLot } from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import type {
    Product,
    ProductResponse,
} from '@/app/core/inventory/product-service/product.types';
import type { ProductUnit } from '@/app/core/inventory/product-unit-service/product-unit.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    CustomSelectOption,
    CustomSelectValue,
} from '@/app/core/utils/index.type';
import { SessionService } from '@/app/core/auth/session.service';
import { InventoryLotService } from '@/app/core/inventory/inventory-lot-service/inventory-lot.service';
import { ProductService } from '@/app/core/inventory/product-service/product.service';
import { ProductUnitService } from '@/app/core/inventory/product-unit-service/product-unit.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-create-inventory-lot',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatButtonModule,
        MatIconModule,
        FormField,
        CustomSelectComponent,
    ],
    templateUrl: './create-inventory-lot.html',
})
export class CreateInventoryLotComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _dialogRef = inject(
        MatDialogRef<CreateInventoryLotComponent>,
        { optional: true },
    );
    private readonly _inventoryLotService = inject(InventoryLotService);
    private readonly _productService = inject(ProductService);
    private readonly _productUnitService = inject(ProductUnitService);
    private readonly _sessionService = inject(SessionService);
    private readonly _spinner = inject(NgxSpinnerService);

    protected readonly closeLotButtonConfig: ButtonCustomType = {
        title: 'Cancelar',
        icon: 'x',
        class: 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-zinc-800 dark:text-gray-200',
    };
    protected readonly isSubmittingInventoryLot = signal(false);
    protected readonly isLoadingProductsLot = signal(false);
    protected readonly isLoadingProductUnitsLot = signal(false);
    protected readonly pageIndexProductsLot = signal(1);
    protected readonly pageSizeProductsLot = signal(10);
    protected readonly productOptionsLot = signal<CustomSelectOption[]>([]);
    protected readonly productsCatalogLot = signal<Product[]>([]);
    protected readonly productUnitsCatalogLot = signal<ProductUnit[]>([]);
    protected readonly productUnitOptionsLot = signal<CustomSelectOption[]>([]);
    protected readonly dateValidationErrorLot = signal<string | null>(null);
    private readonly productSearchSubjectLot = new Subject<string>();

    protected readonly createInventoryLotModel = signal({
        idProduct: '',
        idProductUnit: '',
        supplierName: '',
        lotCode: '',
        initialQuantity: 10,
        unitCost: 1.5,
        basePrice: 3.5,
        entryDate: this.getTodayIsoDate(),
        expirationDate: this.getFutureIsoDate(7),
    });

    protected readonly selectedProductLot = computed(() => {
        const idProduct = this.createInventoryLotModel().idProduct;
        return (
            this.productsCatalogLot().find((item) => item.id === idProduct) ??
            null
        );
    });

    protected readonly isSelectedProductPerishableLot = computed(() => {
        const selected = this.selectedProductLot();
        return selected ? selected.isPerishable : true;
    });

    protected readonly selectedProductUnitLot = computed(() => {
        const idUnit = this.createInventoryLotModel().idProductUnit;
        return (
            this.productUnitsCatalogLot().find((item) => item.id === idUnit) ??
            null
        );
    });

    protected readonly computedBaseUnitsLot = computed(() => {
        const rawQty = Math.max(
            0,
            Math.trunc(Number(this.createInventoryLotModel().initialQuantity || 0)),
        );
        const factor = this.selectedProductUnitLot()?.conversionFactor ?? 1;
        return rawQty * factor;
    });

    protected readonly createInventoryLotForm = form(
        this.createInventoryLotModel,
        (formField) => {
            required(formField.idProduct, {
                message: 'Debe seleccionar un producto',
            });
            required(formField.supplierName, {
                message: 'Debe ingresar el nombre del proveedor',
            });
            maxLength(formField.supplierName, 150, {
                message: 'Máximo 150 caracteres',
            });
            required(formField.lotCode, {
                message: 'Debe ingresar el código del lote',
            });
            maxLength(formField.lotCode, 60, {
                message: 'Máximo 60 caracteres',
            });
            min(formField.initialQuantity, 1, {
                message: 'La cantidad debe ser al menos 1',
            });
            validate(formField.initialQuantity, ({ value }) => {
                if (!Number.isInteger(Number(value()))) {
                    return {
                        kind: 'integer',
                        message:
                            'La cantidad debe ser un número entero exacto (sin fracciones)',
                    };
                }
                return null;
            });
            min(formField.unitCost, 0, {
                message: 'El costo no puede ser negativo',
            });
            min(formField.basePrice, 0.01, {
                message: 'El precio base debe ser mayor a 0',
            });
            required(formField.entryDate, {
                message: 'Debe indicar la fecha de ingreso',
            });
        },
    );

    ngOnInit(): void {
        this.setupProductSearchSubscriptionLot();
        this.loadInitialProductsLot();
    }

    protected onProductSearchLot(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.productSearchSubjectLot.next(trimmed);
        }
    }

    protected onProductSelectedLot(value: CustomSelectValue): void {
        if (typeof value !== 'string' || !value) {
            this.productUnitsCatalogLot.set([]);
            this.productUnitOptionsLot.set([]);
            this.createInventoryLotModel.update((current) => ({
                ...current,
                idProductUnit: '',
            }));
            return;
        }
        const selectedProduct = this.productsCatalogLot().find(
            (item) => item.id === value,
        );
        if (selectedProduct) {
            const numericPrice = Number(selectedProduct.basePrice);
            this.createInventoryLotModel.update((current) => ({
                ...current,
                basePrice:
                    Number.isFinite(numericPrice) && numericPrice > 0
                        ? numericPrice
                        : current.basePrice,
            }));
        }
        this.loadProductUnitsForLot(value);
    }

    protected handleLotCodeInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        const normalized = input.value.toUpperCase();
        this.createInventoryLotModel.update((current) => ({
            ...current,
            lotCode: normalized,
        }));
    }

    protected saveInventoryLot(event: Event): void {
        event.preventDefault();
        this.dateValidationErrorLot.set(null);
        const model = this.createInventoryLotModel();
        const isPerishable = this.isSelectedProductPerishableLot();

        if (isPerishable) {
            if (!model.expirationDate) {
                this.dateValidationErrorLot.set(
                    'Los productos perecederos requieren fecha de caducidad.',
                );
                return;
            }
            if (model.expirationDate <= model.entryDate) {
                this.dateValidationErrorLot.set(
                    'La fecha de caducidad debe ser posterior a la fecha de ingreso.',
                );
                return;
            }
        }

        void submit(this.createInventoryLotForm, async () => {
            this.isSubmittingInventoryLot.set(true);
            this._spinner.show();
            try {
                const payload = this.createInventoryLotModel();
                const createdLot = await firstValueFrom(
                    this.createInventoryLot$({
                        idProduct: payload.idProduct,
                        idProductUnit: payload.idProductUnit || undefined,
                        supplierName: payload.supplierName.trim(),
                        lotCode: payload.lotCode.trim().toUpperCase(),
                        initialQuantity: Math.trunc(
                            Number(payload.initialQuantity),
                        ),
                        unitCost: Number(payload.unitCost),
                        basePrice: Number(payload.basePrice),
                        entryDate: payload.entryDate,
                        expirationDate: isPerishable
                            ? payload.expirationDate
                            : null,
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
                    `Lote ${createdLot.lotCode} registrado con ${createdLot.initialQuantity} unidades base.`,
                );
                this._dialogRef?.close(createdLot);
            } finally {
                this.isSubmittingInventoryLot.set(false);
            }
        });
    }

    protected closeLotModal(): void {
        this._dialogRef?.close();
    }

    private loadProductUnitsForLot(idProduct: string): void {
        this.isLoadingProductUnitsLot.set(true);
        this.loadProductUnitsByProduct$(idProduct)
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingProductUnitsLot.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((units) => {
                const purchaseUnits = units.filter((u) => u.isPurchaseUnit);
                this.productUnitsCatalogLot.set(purchaseUnits);
                this.productUnitOptionsLot.set(
                    purchaseUnits
                        .filter((u): u is ProductUnit & { id: string } => !!u.id)
                        .map((u) => ({
                            value: u.id,
                            label: u.isBaseUnit
                                ? `${u.name} (Base · 1 ud)`
                                : `${u.name} (${u.conversionFactor} uds base)`,
                        })),
                );
                const defaultUnit =
                    purchaseUnits.find((u) => u.isBaseUnit) ?? purchaseUnits[0];
                this.createInventoryLotModel.update((current) => ({
                    ...current,
                    idProductUnit: defaultUnit?.id ?? '',
                }));
            });
    }

    private loadInitialProductsLot(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.productOptionsLot.set([]);
            this.productsCatalogLot.set([]);
            return;
        }
        this.isLoadingProductsLot.set(true);
        this.pageIndexProductsLot.set(1);
        this.loadProductsLot$(companyId, '')
            .pipe(
                finalize(() => {
                    this.isLoadingProductsLot.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.mapProductOptionsLot(response.data);
                },
            });
    }

    private setupProductSearchSubscriptionLot(): void {
        this.productSearchSubjectLot
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.productOptionsLot.set([]);
                        return of({
                            data: [],
                            total: 0,
                            page: 1,
                            limit: 10,
                        } as ProductResponse);
                    }
                    this.isLoadingProductsLot.set(true);
                    this.pageIndexProductsLot.set(1);
                    return this.loadProductsLot$(companyId, searchTerm).pipe(
                        finalize(() => {
                            this.isLoadingProductsLot.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.mapProductOptionsLot(response.data);
                },
            });
    }

    private mapProductOptionsLot(products: Product[]): void {
        this.productsCatalogLot.set(products);
        this.productOptionsLot.set(
            products
                .filter((item): item is Product & { id: string } => !!item.id)
                .map((item) => ({
                    value: item.id,
                    label: `${item.code} · ${item.name} ($${Number(item.basePrice).toFixed(2)})`,
                })),
        );
    }

    private getTodayIsoDate(): string {
        return new Date().toISOString().slice(0, 10);
    }

    private getFutureIsoDate(daysOffset: number): string {
        const date = new Date();
        date.setDate(date.getDate() + daysOffset);
        return date.toISOString().slice(0, 10);
    }

    private loadProductsLot$(
        companyId: string,
        searchTerm: string,
    ): Observable<ProductResponse> {
        return this._productService.findAll(
            this.pageIndexProductsLot(),
            this.pageSizeProductsLot(),
            { idCompany: companyId, isActive: true },
            searchTerm,
            'name',
            'asc',
        );
    }

    private loadProductUnitsByProduct$(
        idProduct: string,
    ): Observable<ProductUnit[]> {
        return this._productUnitService.findByProduct(idProduct);
    }

    private createInventoryLot$(
        payload: Pick<
            InventoryLot,
            | 'idProduct'
            | 'idProductUnit'
            | 'supplierName'
            | 'lotCode'
            | 'initialQuantity'
            | 'unitCost'
            | 'basePrice'
            | 'entryDate'
            | 'expirationDate'
        >,
    ): Observable<InventoryLot> {
        return this._inventoryLotService.create(payload);
    }
}
