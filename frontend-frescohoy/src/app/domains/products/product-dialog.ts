import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type { Category } from '@/app/core/services/categories.service';
import type {
    Product,
    ProductPayload,
} from '@/app/core/services/products.service';
import type { Unit } from '@/app/core/services/units.service';
import { ProductsService } from '@/app/core/services/products.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

export type ProductDialogData = {
    categories: Category[];
    product: Product | null;
    units: Unit[];
};

@Component({
    selector: 'app-product-dialog',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    template: `
        <div
            class="flex w-full flex-col gap-5 rounded-3xl bg-white p-6 dark:bg-zinc-900"
        >
            <div
                class="flex items-center justify-between border-b border-gray-200 pb-4 dark:border-zinc-800"
            >
                <div>
                    <div
                        class="text-xs font-extrabold tracking-widest text-emerald-600 uppercase dark:text-emerald-400"
                    >
                        Catálogo
                    </div>
                    <h2
                        class="text-xl font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        {{
                            existing ? 'Editar Producto' : 'Nuevo Producto'
                        }}
                    </h2>
                </div>
                <button
                    type="button"
                    mat-icon-button
                    (click)="close(false)"
                    aria-label="Cerrar modal"
                >
                    <mat-icon svgIcon="x" class="h-5 w-5 text-gray-500" />
                </button>
            </div>

            <form (submit)="save($event)" class="flex flex-col gap-4">
                <div class="flex flex-col gap-1.5">
                    <label
                        for="productNameInput"
                        class="px-1 text-xs font-bold text-gray-500 uppercase"
                    >
                        Nombre *
                    </label>
                    <input
                        id="productNameInput"
                        name="name"
                        type="text"
                        required
                        maxlength="120"
                        [ngModel]="name()"
                        (ngModelChange)="name.set($event)"
                        placeholder="Ej. Leche entera UHT, Detergente líquido..."
                        class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                    />
                </div>

                <div class="flex flex-col gap-1.5">
                    <label
                        for="productDescriptionInput"
                        class="px-1 text-xs font-bold text-gray-500 uppercase"
                    >
                        Descripción
                    </label>
                    <textarea
                        id="productDescriptionInput"
                        name="description"
                        rows="2"
                        [ngModel]="description()"
                        (ngModelChange)="description.set($event)"
                        placeholder="Descripción opcional del producto..."
                        class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                    ></textarea>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div class="flex flex-col gap-1.5">
                        <label
                            for="productCategorySelect"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Categoría *
                        </label>
                        <select
                            id="productCategorySelect"
                            name="categoryId"
                            required
                            [ngModel]="categoryId()"
                            (ngModelChange)="categoryId.set($event)"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        >
                            <option value="" disabled>
                                Selecciona una categoría
                            </option>
                            @for (cat of data.categories; track cat.id) {
                                @if (cat.isActive || cat.id === categoryId()) {
                                    <option [value]="cat.id">
                                        {{ cat.name }}
                                        {{ !cat.isActive ? '(Inactiva)' : '' }}
                                    </option>
                                }
                            }
                        </select>
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="productUnitSelect"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Unidad *
                        </label>
                        <select
                            id="productUnitSelect"
                            name="unitId"
                            required
                            [ngModel]="unitId()"
                            (ngModelChange)="unitId.set($event)"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        >
                            <option value="" disabled>
                                Selecciona una unidad
                            </option>
                            @for (unit of data.units; track unit.id) {
                                @if (unit.isActive || unit.id === unitId()) {
                                    <option [value]="unit.id">
                                        {{ unit.name }}
                                        {{
                                            !unit.isActive ? '(Inactiva)' : ''
                                        }}
                                    </option>
                                }
                            }
                        </select>
                    </div>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div class="flex flex-col gap-1.5">
                        <label
                            for="productPriceInput"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Precio unitario ($) *
                        </label>
                        <input
                            id="productPriceInput"
                            name="price"
                            type="number"
                            required
                            min="0.01"
                            step="0.01"
                            [ngModel]="price()"
                            (ngModelChange)="price.set($event)"
                            placeholder="0.00"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        />
                    </div>

                    <div class="flex items-end pb-1">
                        <label
                            for="productPerishableCheck"
                            class="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-gray-200"
                        >
                            <input
                                id="productPerishableCheck"
                                name="isPerishable"
                                type="checkbox"
                                [ngModel]="isPerishable()"
                                (ngModelChange)="isPerishable.set($event)"
                                class="size-4 accent-emerald-600"
                            />
                            <span>Es perecible (requiere caducidad)</span>
                        </label>
                    </div>
                </div>

                <div
                    class="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-zinc-800"
                >
                    <button
                        type="button"
                        (click)="close(false)"
                        class="cursor-pointer rounded-2xl bg-gray-100 px-5 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-200 dark:bg-zinc-800 dark:text-gray-200"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        [disabled]="saving()"
                        class="flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                    >
                        <mat-icon svgIcon="check" class="h-4 w-4" />
                        <span>{{ saving() ? 'Guardando...' : 'Guardar' }}</span>
                    </button>
                </div>
            </form>
        </div>
    `,
})
export class ProductDialogComponent {
    private readonly _dialogRef = inject(MatDialogRef<ProductDialogComponent>);
    private readonly _service = inject(ProductsService);
    protected readonly data = inject<ProductDialogData>(MAT_DIALOG_DATA);
    protected readonly existing = this.data.product;
    protected readonly name = signal(this.existing?.name ?? '');
    protected readonly description = signal(this.existing?.description ?? '');
    protected readonly categoryId = signal(this.existing?.categoryId ?? '');
    protected readonly unitId = signal(this.existing?.unitId ?? '');
    protected readonly price = signal<number | string>(
        this.existing ? Number(this.existing.price) : '',
    );
    protected readonly isPerishable = signal(
        this.existing?.isPerishable ?? false,
    );
    protected readonly saving = signal(false);

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        const trimmedName = this.name().trim();
        const parsedPrice = Number(this.price());

        if (!trimmedName) {
            void SwalAlertService.showWarning('El nombre es requerido.');
            return;
        }
        if (!this.categoryId() || !this.unitId()) {
            void SwalAlertService.showWarning(
                'Selecciona una categoría y una unidad.',
            );
            return;
        }
        if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
            void SwalAlertService.showWarning(
                'El precio debe ser mayor a 0.',
            );
            return;
        }

        const trimmedDesc = this.description().trim();
        const payload: ProductPayload = {
            name: trimmedName,
            ...(trimmedDesc ? { description: trimmedDesc } : {}),
            price: parsedPrice,
            isPerishable: this.isPerishable(),
            categoryId: this.categoryId(),
            unitId: this.unitId(),
        };

        this.saving.set(true);
        try {
            if (this.existing) {
                await firstValueFrom(
                    this._service.update(this.existing.id, payload),
                );
            } else {
                await firstValueFrom(this._service.create(payload));
            }
            this._dialogRef.close(true);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.saving.set(false);
        }
    }
}
