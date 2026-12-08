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
    Category,
    CategoryResponse,
} from '@/app/core/inventory/category-service/category.types';
import type { Product } from '@/app/core/inventory/product-service/product.types';
import type { CustomSelectOption } from '@/app/core/utils/index.type';
import { UnitService } from '@/app/core/administration/unit-service/unit.service';
import { SessionService } from '@/app/core/auth/session.service';
import { CategoryService } from '@/app/core/inventory/category-service/category.service';
import { ProductService } from '@/app/core/inventory/product-service/product.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { RichTextEditorCustomComponent } from '@/custom-components/rich-text-editor-custom/rich-text-editor-custom';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-create-edit-product',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatButtonModule,
        MatIconModule,
        FormField,
        CustomSelectComponent,
        RichTextEditorCustomComponent,
    ],
    templateUrl: './create-edit-product.html',
})
export class CreateEditProductComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _dialogRef = inject(
        MatDialogRef<CreateEditProductComponent>,
        { optional: true },
    );
    private readonly _sessionService = inject(SessionService);
    private readonly _productService = inject(ProductService);
    private readonly _categoryService = inject(CategoryService);
    private readonly _unitService = inject(UnitService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly existingProductData = inject<Product | null>(
        MAT_DIALOG_DATA,
        { optional: true },
    );

    protected readonly isEditModeProduct = Boolean(
        this.existingProductData?.id,
    );
    protected readonly isSubmittingProduct = signal(false);
    protected readonly isLoadingCategoriesProduct = signal(false);
    protected readonly isLoadingUnitsProduct = signal(false);
    protected readonly pageIndexCategoriesProduct = signal(1);
    protected readonly pageSizeCategoriesProduct = signal(10);
    protected readonly pageIndexUnitsProduct = signal(1);
    protected readonly pageSizeUnitsProduct = signal(10);
    protected readonly categoryOptionsProduct = signal<CustomSelectOption[]>([]);
    protected readonly unitOptionsProduct = signal<CustomSelectOption[]>([]);
    private readonly categorySearchSubjectProduct = new Subject<string>();
    private readonly unitSearchSubjectProduct = new Subject<string>();

    protected readonly productFormModel = signal({
        code: this.existingProductData?.code ?? '',
        name: this.existingProductData?.name ?? '',
        idCategory: this.existingProductData?.idCategory ?? '',
        idBaseUnit:
            this.existingProductData?.productUnits?.find(
                (unit) => unit.isBaseUnit && unit.isActive,
            )?.idUnit ?? '',
        basePrice: Number(this.existingProductData?.basePrice ?? 1),
        description: this.existingProductData?.description ?? '',
        isPerishable: this.existingProductData?.isPerishable ?? true,
        isActive: this.existingProductData?.isActive ?? true,
    });

    protected readonly productForm = form(this.productFormModel, (formField) => {
        required(formField.code, {
            message: 'Debe ingresar el código del producto',
        });
        maxLength(formField.code, 50, {
            message: 'Máximo 50 caracteres',
        });
        required(formField.name, {
            message: 'Debe ingresar el nombre del producto',
        });
        maxLength(formField.name, 160, {
            message: 'Máximo 160 caracteres',
        });
        required(formField.idCategory, {
            message: 'Debe seleccionar una categoría',
        });
        required(formField.idBaseUnit, {
            message: 'Debe seleccionar la unidad base de existencia',
        });
        min(formField.basePrice, 0.01, {
            message: 'El precio base debe ser mayor a 0',
        });
    });

    ngOnInit(): void {
        this.setupCategorySearchSubscriptionProduct();
        this.setupUnitSearchSubscriptionProduct();
        this.loadInitialCategoriesProduct();
        this.loadInitialUnitsProduct();
    }

    protected handleProductCodeInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.productFormModel.update((current) => ({
            ...current,
            code: input.value.toUpperCase(),
        }));
    }

    protected onCategorySearchProduct(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.categorySearchSubjectProduct.next(trimmed);
        }
    }

    protected onUnitSearchProduct(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.unitSearchSubjectProduct.next(trimmed);
        }
    }

    protected onProductDescriptionChange(value: string): void {
        this.productFormModel.update((current) => ({
            ...current,
            description: value,
        }));
    }

    protected toggleProductPerishable(): void {
        this.productFormModel.update((current) => ({
            ...current,
            isPerishable: !current.isPerishable,
        }));
    }

    protected toggleProductActive(): void {
        this.productFormModel.update((current) => ({
            ...current,
            isActive: !current.isActive,
        }));
    }

    protected saveProduct(event: Event): void {
        event.preventDefault();
        void submit(this.productForm, async () => {
            this.isSubmittingProduct.set(true);
            this._spinner.show();
            try {
                const model = this.productFormModel();
                const plainDescription = this.getPlainTextFromHtml(
                    model.description,
                );
                const payload: Omit<
                    Product,
                    | 'id'
                    | 'idCompany'
                    | 'category'
                    | 'productUnits'
                    | 'createdAt'
                    | 'updatedAt'
                > = {
                    code: model.code.trim().toUpperCase(),
                    name: model.name.trim(),
                    idCategory: model.idCategory,
                    idBaseUnit: model.idBaseUnit,
                    basePrice: Number(model.basePrice),
                    description: plainDescription || null,
                    isPerishable: model.isPerishable,
                    isActive: model.isActive,
                };

                const request$ =
                    this.isEditModeProduct && this.existingProductData?.id
                        ? this.updateProduct$(
                              this.existingProductData.id,
                              payload,
                          )
                        : this.createProduct$(payload);

                const savedProduct = await firstValueFrom(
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
                    this.isEditModeProduct
                        ? `Producto "${savedProduct.name}" actualizado correctamente.`
                        : `Producto "${savedProduct.name}" creado correctamente.`,
                );
                this._dialogRef?.close(savedProduct);
            } finally {
                this.isSubmittingProduct.set(false);
            }
        });
    }

    protected closeProductModal(): void {
        this._dialogRef?.close();
    }

    private loadInitialCategoriesProduct(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.categoryOptionsProduct.set([]);
            return;
        }
        this.isLoadingCategoriesProduct.set(true);
        this.pageIndexCategoriesProduct.set(1);
        this.loadCategoriesProduct$(companyId, '')
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingCategoriesProduct.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyCategoryOptionsProduct(response.data);
            });
    }

    private setupCategorySearchSubscriptionProduct(): void {
        this.categorySearchSubjectProduct
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.categoryOptionsProduct.set([]);
                        return EMPTY;
                    }
                    this.isLoadingCategoriesProduct.set(true);
                    this.pageIndexCategoriesProduct.set(1);
                    return this.loadCategoriesProduct$(
                        companyId,
                        searchTerm,
                    ).pipe(
                        catchError(() => EMPTY),
                        finalize(() => {
                            this.isLoadingCategoriesProduct.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyCategoryOptionsProduct(response.data);
            });
    }

    private loadInitialUnitsProduct(): void {
        if (!this._sessionService.isAdmin) {
            this.unitOptionsProduct.set([]);
            return;
        }
        this.isLoadingUnitsProduct.set(true);
        this.pageIndexUnitsProduct.set(1);
        this.loadUnitsProduct$('')
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingUnitsProduct.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyUnitOptionsProduct(response.data);
            });
    }

    private setupUnitSearchSubscriptionProduct(): void {
        this.unitSearchSubjectProduct
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    if (!this._sessionService.isAdmin) {
                        this.unitOptionsProduct.set([]);
                        return EMPTY;
                    }
                    this.isLoadingUnitsProduct.set(true);
                    this.pageIndexUnitsProduct.set(1);
                    return this.loadUnitsProduct$(searchTerm).pipe(
                        catchError(() => EMPTY),
                        finalize(() => {
                            this.isLoadingUnitsProduct.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.applyUnitOptionsProduct(response.data);
            });
    }

    private applyCategoryOptionsProduct(categories: Category[]): void {
        const list = [...categories];
        const existingCategory = this.existingProductData?.category;
        if (
            existingCategory?.id &&
            !list.some((item) => item.id === existingCategory.id)
        ) {
            list.unshift(existingCategory);
        }
        this.categoryOptionsProduct.set(
            list
                .filter((item) => Boolean(item.id))
                .map((item) => ({
                    value: item.id as string,
                    label: `${item.name} (${item.code})`,
                })),
        );
    }

    private applyUnitOptionsProduct(units: Unit[]): void {
        const list = [...units];
        const existingBaseUnit = this.existingProductData?.productUnits?.find(
            (pu) => pu.isBaseUnit && pu.isActive,
        )?.unit;
        if (
            existingBaseUnit?.id &&
            !list.some((item) => item.id === existingBaseUnit.id)
        ) {
            list.unshift(existingBaseUnit);
        }
        this.unitOptionsProduct.set(
            list
                .filter((item) => Boolean(item.id))
                .map((item) => ({
                    value: item.id as string,
                    label: `${item.name} (${item.symbol})`,
                })),
        );
        if (!this.productFormModel().idBaseUnit && list.length > 0) {
            const preferred =
                list.find((u) => u.code === 'UND') ?? list[0];
            if (preferred?.id) {
                this.productFormModel.update((current) => ({
                    ...current,
                    idBaseUnit: preferred.id as string,
                }));
            }
        }
    }

    private getPlainTextFromHtml(value: string): string {
        return value
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    private loadCategoriesProduct$(
        companyId: string,
        searchTerm: string,
    ): Observable<CategoryResponse> {
        return this._categoryService.findAll(
            this.pageIndexCategoriesProduct(),
            this.pageSizeCategoriesProduct(),
            { idCompany: companyId, isActive: true },
            searchTerm,
            'name',
            'asc',
        );
    }

    private loadUnitsProduct$(searchTerm: string): Observable<UnitResponse> {
        return this._unitService.findAll(
            this.pageIndexUnitsProduct(),
            this.pageSizeUnitsProduct(),
            { isActive: true },
            searchTerm,
            'name',
            'asc',
        );
    }

    private createProduct$(
        payload: Omit<
            Product,
            | 'id'
            | 'idCompany'
            | 'category'
            | 'productUnits'
            | 'createdAt'
            | 'updatedAt'
        >,
    ): Observable<Product> {
        return this._productService.create(payload);
    }

    private updateProduct$(
        id: string,
        payload: Partial<Product>,
    ): Observable<Product> {
        return this._productService.update(id, payload);
    }
}
