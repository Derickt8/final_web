import type { Observable } from 'rxjs';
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
import type {
    Unit,
    UnitResponse,
} from '@/app/core/administration/unit-service/unit.types';
import type {
    Product,
    ProductResponse,
} from '@/app/core/inventory/product-service/product.types';
import type { ProductUnit } from '@/app/core/inventory/product-unit-service/product-unit.types';
import type { CustomSelectOption } from '@/app/core/utils/index.type';
import { UnitService } from '@/app/core/administration/unit-service/unit.service';
import { SessionService } from '@/app/core/auth/session.service';
import { ProductService } from '@/app/core/inventory/product-service/product.service';
import { ProductUnitService } from '@/app/core/inventory/product-unit-service/product-unit.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-create-edit-product-unit',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatButtonModule,
        MatIconModule,
        FormField,
        CustomSelectComponent,
    ],
    templateUrl: './create-edit-product-unit.html',
})
export class CreateEditProductUnitComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _dialogRef = inject(
        MatDialogRef<CreateEditProductUnitComponent>,
        { optional: true },
    );
    private readonly _sessionService = inject(SessionService);
    private readonly _productUnitService = inject(ProductUnitService);
    private readonly _productService = inject(ProductService);
    private readonly _unitService = inject(UnitService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly existingProductUnitDialogData = inject<
        Partial<ProductUnit> & { preselectedIdProduct?: string } | null
    >(MAT_DIALOG_DATA, { optional: true });

    protected readonly isEditModeProductUnit = Boolean(
        this.existingProductUnitDialogData?.id,
    );
    protected readonly isSubmittingProductUnit = signal(false);
    protected readonly isLoadingProductsSelect = signal(false);
    protected readonly isLoadingUnitsSelect = signal(false);
    protected readonly pageIndexProductsSelect = signal(1);
    protected readonly pageSizeProductsSelect = signal(10);
    protected readonly pageIndexUnitsSelect = signal(1);
    protected readonly pageSizeUnitsSelect = signal(10);
    protected readonly productOptionsProductUnit = signal<CustomSelectOption[]>(
        [],
    );
    protected readonly unitOptionsProductUnit = signal<CustomSelectOption[]>(
        [],
    );
    private readonly productSearchSubjectProductUnit = new Subject<string>();
    private readonly unitSearchSubjectProductUnit = new Subject<string>();

    protected readonly productUnitFormModel = signal({
        idProduct:
            this.existingProductUnitDialogData?.idProduct ??
            this.existingProductUnitDialogData?.preselectedIdProduct ??
            '',
        idUnit: this.existingProductUnitDialogData?.idUnit ?? '',
        code: this.existingProductUnitDialogData?.code ?? '',
        name: this.existingProductUnitDialogData?.name ?? '',
        conversionFactor:
            this.existingProductUnitDialogData?.conversionFactor ?? 6,
        isBaseUnit: this.existingProductUnitDialogData?.isBaseUnit ?? false,
        isPurchaseUnit:
            this.existingProductUnitDialogData?.isPurchaseUnit ?? true,
        isSaleUnit: this.existingProductUnitDialogData?.isSaleUnit ?? true,
        isActive: this.existingProductUnitDialogData?.isActive ?? true,
    });

    protected readonly productUnitForm = form(
        this.productUnitFormModel,
        (formField) => {
            required(formField.idProduct, {
                message: 'Debe seleccionar un producto',
            });
            required(formField.idUnit, {
                message: 'Debe seleccionar una presentación global',
            });
            required(formField.code, {
                message: 'Debe ingresar el código de la presentación',
            });
            maxLength(formField.code, 50, {
                message: 'Máximo 50 caracteres',
            });
            required(formField.name, {
                message: 'Debe ingresar el nombre comercial (ej. Caja x12)',
            });
            maxLength(formField.name, 150, {
                message: 'Máximo 150 caracteres',
            });
            min(formField.conversionFactor, 1, {
                message: 'La equivalencia debe ser al menos 1 unidad base',
            });
            validate(formField.conversionFactor, ({ value }) => {
                const numeric = Number(value());
                if (!Number.isInteger(numeric)) {
                    return {
                        kind: 'integer',
                        message:
                            'Debe ser un número entero exacto (sin fracciones)',
                    };
                }
                return null;
            });
        },
    );

    ngOnInit(): void {
        this.setupProductSearchSubscriptionProductUnit();
        this.setupUnitSearchSubscriptionProductUnit();
        this.loadInitialProductsProductUnit();
        this.loadInitialUnitsProductUnit();
    }

    protected handleProductUnitCodeInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.productUnitFormModel.update((current) => ({
            ...current,
            code: input.value.toUpperCase(),
        }));
    }

    protected onProductSearchProductUnit(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.productSearchSubjectProductUnit.next(trimmed);
        }
    }

    protected onUnitSearchProductUnit(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.unitSearchSubjectProductUnit.next(trimmed);
        }
    }

    protected toggleIsBaseUnit(): void {
        this.productUnitFormModel.update((current) => {
            const nextBase = !current.isBaseUnit;
            return {
                ...current,
                isBaseUnit: nextBase,
                conversionFactor: nextBase ? 1 : current.conversionFactor,
            };
        });
    }

    protected toggleIsPurchaseUnit(): void {
        this.productUnitFormModel.update((current) => ({
            ...current,
            isPurchaseUnit: !current.isPurchaseUnit,
        }));
    }

    protected toggleIsSaleUnit(): void {
        this.productUnitFormModel.update((current) => ({
            ...current,
            isSaleUnit: !current.isSaleUnit,
        }));
    }

    protected toggleProductUnitActive(): void {
        this.productUnitFormModel.update((current) => ({
            ...current,
            isActive: !current.isActive,
        }));
    }

    protected async saveProductUnit(event: Event): Promise<void> {
        event.preventDefault();
        if (this.isSubmittingProductUnit()) {
            return;
        }
        await submit(this.productUnitForm, async () => {
            const raw = this.productUnitFormModel();
            const factor = raw.isBaseUnit
                ? 1
                : Math.trunc(Number(raw.conversionFactor));

            this.isSubmittingProductUnit.set(true);
            this._spinner.show();
            try {
                const request$ =
                    this.isEditModeProductUnit &&
                    this.existingProductUnitDialogData?.id
                        ? this.updateProductUnit$(
                              this.existingProductUnitDialogData.id,
                              {
                                  idUnit: raw.idUnit,
                                  code: raw.code.trim().toUpperCase(),
                                  name: raw.name.trim(),
                                  conversionFactor: factor,
                                  isBaseUnit: raw.isBaseUnit,
                                  isPurchaseUnit: raw.isPurchaseUnit,
                                  isSaleUnit: raw.isSaleUnit,
                                  isActive: raw.isActive,
                              },
                          )
                        : this.createProductUnit$({
                              idProduct: raw.idProduct,
                              idUnit: raw.idUnit,
                              code: raw.code.trim().toUpperCase(),
                              name: raw.name.trim(),
                              conversionFactor: factor,
                              isBaseUnit: raw.isBaseUnit,
                              isPurchaseUnit: raw.isPurchaseUnit,
                              isSaleUnit: raw.isSaleUnit,
                              isActive: raw.isActive,
                          });

                const saved = await firstValueFrom(
                    request$.pipe(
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
                    this.isEditModeProductUnit
                        ? `Presentación "${saved.name}" actualizada correctamente.`
                        : `Presentación "${saved.name}" configurada correctamente.`,
                );
                this._dialogRef?.close(saved);
            } finally {
                this.isSubmittingProductUnit.set(false);
            }
        });
    }

    protected closeProductUnitModal(): void {
        this._dialogRef?.close();
    }

    private loadInitialProductsProductUnit(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.productOptionsProductUnit.set([]);
            return;
        }
        this.isLoadingProductsSelect.set(true);
        this.pageIndexProductsSelect.set(1);
        this.loadProductsProductUnit$(companyId, '')
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingProductsSelect.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyProductOptionsProductUnit(response.data);
            });
    }

    private setupProductSearchSubscriptionProductUnit(): void {
        this.productSearchSubjectProductUnit
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.productOptionsProductUnit.set([]);
                        return EMPTY;
                    }
                    this.isLoadingProductsSelect.set(true);
                    this.pageIndexProductsSelect.set(1);
                    return this.loadProductsProductUnit$(
                        companyId,
                        searchTerm,
                    ).pipe(
                        catchError(() => EMPTY),
                        finalize(() => {
                            this.isLoadingProductsSelect.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyProductOptionsProductUnit(response.data);
            });
    }

    private loadInitialUnitsProductUnit(): void {
        if (!this._sessionService.isAdmin) {
            this.unitOptionsProductUnit.set([]);
            return;
        }
        this.isLoadingUnitsSelect.set(true);
        this.pageIndexUnitsSelect.set(1);
        this.loadUnitsProductUnit$('')
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingUnitsSelect.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyUnitOptionsProductUnit(response.data);
            });
    }

    private setupUnitSearchSubscriptionProductUnit(): void {
        this.unitSearchSubjectProductUnit
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    if (!this._sessionService.isAdmin) {
                        this.unitOptionsProductUnit.set([]);
                        return EMPTY;
                    }
                    this.isLoadingUnitsSelect.set(true);
                    this.pageIndexUnitsSelect.set(1);
                    return this.loadUnitsProductUnit$(searchTerm).pipe(
                        catchError(() => EMPTY),
                        finalize(() => {
                            this.isLoadingUnitsSelect.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyUnitOptionsProductUnit(response.data);
            });
    }

    private applyProductOptionsProductUnit(products: Product[]): void {
        const list = [...products];
        const existingProd = this.existingProductUnitDialogData?.product;
        if (
            existingProd?.id &&
            !list.some((item) => item.id === existingProd.id)
        ) {
            list.unshift(existingProd as Product);
        }
        this.productOptionsProductUnit.set(
            list
                .filter((item) => Boolean(item.id))
                .map((item) => ({
                    value: item.id as string,
                    label: `${item.code} - ${item.name}`,
                })),
        );
    }

    private applyUnitOptionsProductUnit(units: Unit[]): void {
        const list = [...units];
        const existingUnit = this.existingProductUnitDialogData?.unit;
        if (
            existingUnit?.id &&
            !list.some((item) => item.id === existingUnit.id)
        ) {
            list.unshift(existingUnit);
        }
        this.unitOptionsProductUnit.set(
            list
                .filter((item) => Boolean(item.id))
                .map((item) => ({
                    value: item.id as string,
                    label: `${item.name} (${item.symbol})`,
                })),
        );
    }

    private loadProductsProductUnit$(
        companyId: string,
        searchTerm: string,
    ): Observable<ProductResponse> {
        return this._productService.findAll(
            this.pageIndexProductsSelect(),
            this.pageSizeProductsSelect(),
            { idCompany: companyId, isActive: true },
            searchTerm,
            'name',
            'asc',
        );
    }

    private loadUnitsProductUnit$(
        searchTerm: string,
    ): Observable<UnitResponse> {
        return this._unitService.findAll(
            this.pageIndexUnitsSelect(),
            this.pageSizeUnitsSelect(),
            { isActive: true },
            searchTerm,
            'name',
            'asc',
        );
    }

    private createProductUnit$(
        payload: Omit<
            ProductUnit,
            'id' | 'idCompany' | 'product' | 'unit' | 'createdAt' | 'updatedAt'
        >,
    ): Observable<ProductUnit> {
        return this._productUnitService.create(payload);
    }

    private updateProductUnit$(
        id: string,
        payload: Partial<ProductUnit>,
    ): Observable<ProductUnit> {
        return this._productUnitService.update(id, payload);
    }
}
