import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type {
    InventoryItem,
    InventoryPayload,
} from '@/app/core/services/inventory.service';
import type { Product } from '@/app/core/services/products.service';
import { InventoryService } from '@/app/core/services/inventory.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

export type InventoryDialogData = {
    item: InventoryItem | null;
    products: Product[];
};

@Component({
    selector: 'app-inventory-dialog',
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
                        Stock y Lotes
                    </div>
                    <h2
                        class="text-xl font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        {{
                            existing
                                ? 'Editar Lote de Inventario'
                                : 'Nuevo Lote de Inventario'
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
                        for="inventoryProductSelect"
                        class="px-1 text-xs font-bold text-gray-500 uppercase"
                    >
                        Producto *
                    </label>
                    <select
                        id="inventoryProductSelect"
                        name="productId"
                        required
                        [ngModel]="productId()"
                        (ngModelChange)="onProductChange($event)"
                        class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                    >
                        <option value="" disabled>
                            Selecciona un producto
                        </option>
                        @for (prod of data.products; track prod.id) {
                            @if (prod.isActive || prod.id === productId()) {
                                <option [value]="prod.id">
                                    {{ prod.name }} ({{ prod.unit.name }})
                                    {{ !prod.isActive ? '- Inactivo' : '' }}
                                </option>
                            }
                        }
                    </select>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div class="flex flex-col gap-1.5">
                        <label
                            for="inventoryStockInput"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Stock (cantidad) *
                        </label>
                        <input
                            id="inventoryStockInput"
                            name="stock"
                            type="number"
                            required
                            min="0"
                            step="1"
                            [ngModel]="stock()"
                            (ngModelChange)="stock.set($event)"
                            placeholder="Ej. 25"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        />
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="inventoryExpirationInput"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Fecha de caducidad
                            {{ isPerishable() ? '*' : '(opcional)' }}
                        </label>
                        @if (isPerishable() || !selectedProduct()) {
                            <input
                                id="inventoryExpirationInput"
                                name="expirationDate"
                                type="date"
                                [required]="isPerishable()"
                                [ngModel]="expirationDate()"
                                (ngModelChange)="expirationDate.set($event)"
                                class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                            />
                        } @else {
                            <div
                                class="flex h-[42px] items-center rounded-2xl border border-gray-200 bg-gray-50 px-4 text-xs font-semibold text-sky-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-sky-300"
                            >
                                Producto no perecible (sin caducidad)
                            </div>
                        }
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
export class InventoryDialogComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<InventoryDialogComponent>,
    );
    private readonly _service = inject(InventoryService);
    protected readonly data = inject<InventoryDialogData>(MAT_DIALOG_DATA);
    protected readonly existing = this.data.item;
    protected readonly productId = signal(this.existing?.productId ?? '');
    protected readonly stock = signal<number | string>(
        this.existing?.stock ?? '',
    );
    protected readonly expirationDate = signal(
        this.existing?.expirationDate
            ? this.existing.expirationDate.slice(0, 10)
            : '',
    );
    protected readonly saving = signal(false);

    protected readonly selectedProduct = computed(
        () =>
            this.data.products.find((p) => p.id === this.productId()) ?? null,
    );

    protected readonly isPerishable = computed(
        () => this.selectedProduct()?.isPerishable ?? false,
    );

    protected onProductChange(newProductId: string): void {
        this.productId.set(newProductId);
        const prod = this.data.products.find((p) => p.id === newProductId);
        if (prod && !prod.isPerishable) {
            this.expirationDate.set('');
        }
    }

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        if (!this.productId()) {
            void SwalAlertService.showWarning('Selecciona un producto.');
            return;
        }
        const parsedStock = Number(this.stock());
        if (!Number.isInteger(parsedStock) || parsedStock < 0) {
            void SwalAlertService.showWarning(
                'El stock debe ser un número entero mayor o igual a 0.',
            );
            return;
        }
        const rawDate = this.expirationDate().trim();
        if (this.isPerishable() && !rawDate) {
            void SwalAlertService.showWarning(
                'Los productos perecibles requieren fecha de caducidad.',
            );
            return;
        }

        const payload: InventoryPayload = {
            productId: this.productId(),
            stock: parsedStock,
            expirationDate: this.isPerishable() ? rawDate : null,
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
