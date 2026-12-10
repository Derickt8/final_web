import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    effect,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    FormField,
    form,
    min,
    required,
    submit,
    validate,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogModule,
    MatDialogRef,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgxSpinnerService } from 'ngx-spinner';
import { finalize, firstValueFrom, timeout } from 'rxjs';
import type { InventoryItem } from '@/app/core/inventory/inventory.types';
import type { Product, ProductResponse } from '@/app/core/products/product.types';
import type { CustomSelectOption } from '@/app/core/utils/index.type';
import { InventoryService } from '@/app/core/services/inventory.service';
import { ProductsService } from '@/app/core/services/products.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-inventory',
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
    templateUrl: './edit-inventory.html',
    styleUrl: './edit-inventory.css',
})
export class EditInventoryComponent implements OnInit {
    private readonly _dialogRef = inject(
        MatDialogRef<EditInventoryComponent, boolean>,
        { optional: true },
    );
    private readonly _inventoryService = inject(InventoryService);
    private readonly _productsService = inject(ProductsService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);
    protected readonly existingInventory =
        inject<InventoryItem>(MAT_DIALOG_DATA);

    protected readonly isSubmittingInventory = signal(false);
    protected readonly selectorPageIndexInventory = signal(1);
    protected readonly selectorPageSizeInventory = signal(10);
    protected readonly productsCatalogInventory = signal<Product[]>([
        this.existingInventory.product,
    ]);
    protected readonly productOptionsInventory = computed<CustomSelectOption[]>(
        () =>
            this.productsCatalogInventory().map((prod) => ({
                label: prod.isActive
                    ? `${prod.name} (${prod.unit.name})`
                    : `${prod.name} (${prod.unit.name}) - Inactivo`,
                value: prod.id,
            })),
    );

    protected readonly editInventoryModel = signal({
        productId: this.existingInventory.productId,
        stock: this.existingInventory.stock as number | null,
        expirationDate: this.existingInventory.expirationDate
            ? this.existingInventory.expirationDate.slice(0, 10)
            : '',
    });

    protected readonly selectedProductInventory = computed(
        () =>
            this.productsCatalogInventory().find(
                (prod) => prod.id === this.editInventoryModel().productId,
            ) ?? null,
    );

    protected readonly isPerishableInventory = computed(
        () => this.selectedProductInventory()?.isPerishable ?? false,
    );

    protected readonly editInventoryForm = form(
        this.editInventoryModel,
        (field) => {
            required(field.productId, { message: 'Selecciona un producto' });
            required(field.stock, { message: 'El stock es obligatorio' });
            min(field.stock, 0, {
                message: 'El stock debe ser mayor o igual a 0',
            });
            validate(field.stock, ({ value }) => {
                const current = value();
                if (current !== null && !Number.isInteger(current)) {
                    return {
                        kind: 'integer',
                        message: 'El stock debe ser un número entero',
                    };
                }
                return null;
            });
            required(field.expirationDate, {
                message: 'Los productos perecibles requieren fecha de caducidad',
                when: () => this.isPerishableInventory(),
            });
        },
    );

    constructor() {
        effect(() => {
            const product = this.selectedProductInventory();
            if (product && !product.isPerishable) {
                if (this.editInventoryModel().expirationDate !== '') {
                    this.editInventoryModel.update((prev) => ({
                        ...prev,
                        expirationDate: '',
                    }));
                }
            }
        });
    }

    ngOnInit(): void {
        this.loadInitialDataInventory();
    }

    protected loadInitialDataInventory(): void {
        void this._ngxSpinnerService.show();
        this.loadProductsInventory$(
            this.selectorPageIndexInventory(),
            this.selectorPageSizeInventory(),
            '',
        )
            .pipe(
                timeout(15000),
                finalize(() => void this._ngxSpinnerService.hide()),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.productsCatalogInventory.set(
                        this.mergeCurrentProduct(response.data),
                    );
                },
                error: (error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                },
            });
    }

    protected onSearchProductsInventory(term: string): void {
        this.selectorPageIndexInventory.set(1);
        this.loadProductsInventory$(
            this.selectorPageIndexInventory(),
            this.selectorPageSizeInventory(),
            term,
        )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((response) => {
                this.productsCatalogInventory.set(response.data);
            });
    }

    protected saveInventory(event: Event): void {
        event.preventDefault();
        void submit(this.editInventoryForm, {
            action: async () => {
                const model = this.editInventoryModel();
                if (model.stock === null) {
                    return;
                }
                const trimmedDate = model.expirationDate.trim();
                const payload: Partial<InventoryItem> = {
                    productId: model.productId,
                    stock: model.stock,
                    expirationDate: this.isPerishableInventory()
                        ? trimmedDate
                        : null,
                };

                this.isSubmittingInventory.set(true);
                void this._ngxSpinnerService.show();
                try {
                    await firstValueFrom(
                        this.updateInventory$(
                            this.existingInventory.id,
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
                    this.isSubmittingInventory.set(false);
                }
            },
            onInvalid: () => {
                this.editInventoryForm.productId().markAsTouched();
                this.editInventoryForm.stock().markAsTouched();
                this.editInventoryForm.expirationDate().markAsTouched();
            },
        });
    }

    protected closeInventoryModal(saved: boolean): void {
        this._dialogRef?.close(saved);
    }

    private mergeCurrentProduct(products: Product[]): Product[] {
        if (
            products.some(
                (prod) => prod.id === this.existingInventory.productId,
            )
        ) {
            return products;
        }
        return [this.existingInventory.product, ...products];
    }

    private loadProductsInventory$(
        page: number,
        limit: number,
        search: string,
    ): Observable<ProductResponse> {
        return this._productsService.findAll(
            page,
            limit,
            { isActive: true },
            search,
        );
    }

    private updateInventory$(
        id: string,
        payload: Partial<InventoryItem>,
    ): Observable<InventoryItem> {
        return this._inventoryService.update(id, payload);
    }
}
