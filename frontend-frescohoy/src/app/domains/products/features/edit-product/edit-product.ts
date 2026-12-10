import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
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
    FormField,
    form,
    maxLength,
    min,
    required,
    submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogModule,
    MatDialogRef,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgxSpinnerService } from 'ngx-spinner';
import { finalize, firstValueFrom, forkJoin, timeout } from 'rxjs';
import type { CategoryResponse } from '@/app/core/categories/category.types';
import type { Product } from '@/app/core/products/product.types';
import type { UnitResponse } from '@/app/core/units/unit.types';
import type { CustomSelectOption } from '@/app/core/utils/index.type';
import { CategoriesService } from '@/app/core/services/categories.service';
import { ProductsService } from '@/app/core/services/products.service';
import { UnitsService } from '@/app/core/services/units.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-product',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        FormField,
        CustomSelectComponent,
    ],
    templateUrl: './edit-product.html',
    styleUrl: './edit-product.css',
})
export class EditProductComponent implements OnInit {
    private readonly _dialogRef = inject(
        MatDialogRef<EditProductComponent, boolean>,
        { optional: true },
    );
    private readonly _productsService = inject(ProductsService);
    private readonly _categoriesService = inject(CategoriesService);
    private readonly _unitsService = inject(UnitsService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);
    protected readonly existingProduct = inject<Product>(MAT_DIALOG_DATA);

    protected readonly isSubmittingProduct = signal(false);
    protected readonly selectorPageIndexProduct = signal(1);
    protected readonly selectorPageSizeProduct = signal(10);
    protected readonly categoryOptionsProduct = signal<CustomSelectOption[]>([
        {
            label: this.existingProduct.category.name,
            value: this.existingProduct.categoryId,
        },
    ]);
    protected readonly unitOptionsProduct = signal<CustomSelectOption[]>([
        {
            label: this.existingProduct.unit.name,
            value: this.existingProduct.unitId,
        },
    ]);

    protected readonly editProductModel = signal({
        name: this.existingProduct.name,
        description: this.existingProduct.description ?? '',
        categoryId: this.existingProduct.categoryId,
        unitId: this.existingProduct.unitId,
        price: Number(this.existingProduct.price) as number | null,
        isPerishable: this.existingProduct.isPerishable,
    });

    protected readonly editProductForm = form(
        this.editProductModel,
        (field) => {
            required(field.name, { message: 'El nombre es obligatorio' });
            maxLength(field.name, 150, { message: 'Máximo 150 caracteres' });
            required(field.categoryId, {
                message: 'Selecciona una categoría',
            });
            required(field.unitId, { message: 'Selecciona una unidad' });
            required(field.price, { message: 'El precio es obligatorio' });
            min(field.price, 0.01, { message: 'El precio debe ser mayor a 0' });
        },
    );

    ngOnInit(): void {
        this.loadInitialDataProduct();
    }

    protected loadInitialDataProduct(): void {
        void this._ngxSpinnerService.show();
        forkJoin({
            categories: this.loadCategoriesProduct$(
                this.selectorPageIndexProduct(),
                this.selectorPageSizeProduct(),
                '',
            ),
            units: this.loadUnitsProduct$(
                this.selectorPageIndexProduct(),
                this.selectorPageSizeProduct(),
                '',
            ),
        })
            .pipe(
                timeout(15000),
                finalize(() => void this._ngxSpinnerService.hide()),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: ({ categories, units }) => {
                    this.categoryOptionsProduct.set(
                        this.mergeCurrentOption(
                            categories.data.map((cat) => ({
                                label: cat.name,
                                value: cat.id,
                            })),
                            this.existingProduct.categoryId,
                            this.existingProduct.category.name,
                            this.existingProduct.category.isActive,
                        ),
                    );
                    this.unitOptionsProduct.set(
                        this.mergeCurrentOption(
                            units.data.map((unit) => ({
                                label: unit.name,
                                value: unit.id,
                            })),
                            this.existingProduct.unitId,
                            this.existingProduct.unit.name,
                            this.existingProduct.unit.isActive,
                        ),
                    );
                },
                error: (error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                },
            });
    }

    protected onSearchCategoriesProduct(term: string): void {
        this.selectorPageIndexProduct.set(1);
        this.loadCategoriesProduct$(
            this.selectorPageIndexProduct(),
            this.selectorPageSizeProduct(),
            term,
        )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((res) => {
                this.categoryOptionsProduct.set(
                    res.data.map((cat) => ({
                        label: cat.name,
                        value: cat.id,
                    })),
                );
            });
    }

    protected onSearchUnitsProduct(term: string): void {
        this.selectorPageIndexProduct.set(1);
        this.loadUnitsProduct$(
            this.selectorPageIndexProduct(),
            this.selectorPageSizeProduct(),
            term,
        )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((res) => {
                this.unitOptionsProduct.set(
                    res.data.map((unit) => ({
                        label: unit.name,
                        value: unit.id,
                    })),
                );
            });
    }

    protected saveProduct(event: Event): void {
        event.preventDefault();
        void submit(this.editProductForm, {
            action: async () => {
                const model = this.editProductModel();
                const trimmedName = model.name.trim();
                if (!trimmedName || model.price === null) {
                    return;
                }
                const trimmedDescription = model.description.trim();
                const payload: Partial<Product> = {
                    name: trimmedName,
                    ...(trimmedDescription
                        ? { description: trimmedDescription }
                        : {}),
                    price: model.price,
                    isPerishable: model.isPerishable,
                    categoryId: model.categoryId,
                    unitId: model.unitId,
                };

                this.isSubmittingProduct.set(true);
                void this._ngxSpinnerService.show();
                try {
                    await firstValueFrom(
                        this.updateProduct$(
                            this.existingProduct.id,
                            payload,
                        ).pipe(
                            timeout(15000),
                            finalize(() => void this._ngxSpinnerService.hide()),
                        ),
                    );
                    this._dialogRef?.close(true);
                } catch (error) {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error as HttpErrorResponse),
                    );
                } finally {
                    this.isSubmittingProduct.set(false);
                }
            },
            onInvalid: () => {
                this.editProductForm.name().markAsTouched();
                this.editProductForm.categoryId().markAsTouched();
                this.editProductForm.unitId().markAsTouched();
                this.editProductForm.price().markAsTouched();
            },
        });
    }

    protected closeProductModal(saved: boolean): void {
        this._dialogRef?.close(saved);
    }

    private mergeCurrentOption(
        options: CustomSelectOption[],
        currentId: string,
        currentName: string,
        isCurrentActive: boolean,
    ): CustomSelectOption[] {
        if (options.some((opt) => opt.value === currentId)) {
            return options;
        }
        return [
            {
                label: isCurrentActive
                    ? currentName
                    : `${currentName} (Inactivo)`,
                value: currentId,
            },
            ...options,
        ];
    }

    private loadCategoriesProduct$(
        page: number,
        limit: number,
        search: string,
    ): Observable<CategoryResponse> {
        return this._categoriesService.findAll(
            page,
            limit,
            { isActive: true },
            search,
        );
    }

    private loadUnitsProduct$(
        page: number,
        limit: number,
        search: string,
    ): Observable<UnitResponse> {
        return this._unitsService.findAll(
            page,
            limit,
            { isActive: true },
            search,
        );
    }

    private updateProduct$(
        id: string,
        payload: Partial<Product>,
    ): Observable<Product> {
        return this._productsService.update(id, payload);
    }
}
