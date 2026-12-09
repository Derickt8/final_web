import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type { InventoryItem } from '@/app/core/services/inventory.service';
import type { Product } from '@/app/core/services/products.service';
import { InventoryService } from '@/app/core/services/inventory.service';
import { ProductsService } from '@/app/core/services/products.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';
import type { InventoryDialogData } from './inventory-dialog';
import { InventoryDialogComponent } from './inventory-dialog';

@Component({
    selector: 'app-inventory-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    template: `
        <div class="mx-auto flex max-w-6xl flex-col gap-6 p-6">
            <div
                class="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-gray-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
                <div>
                    <div
                        class="text-xs font-extrabold tracking-widest text-emerald-600 uppercase dark:text-emerald-400"
                    >
                        Stock y Lotes
                    </div>
                    <h1
                        class="text-2xl font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        Inventario
                    </h1>
                </div>
                <div class="flex flex-wrap items-center gap-3">
                    <div class="relative">
                        <label for="searchInventory" class="sr-only">
                            Buscar en inventario
                        </label>
                        <input
                            id="searchInventory"
                            type="text"
                            [ngModel]="search()"
                            (ngModelChange)="search.set($event)"
                            placeholder="Buscar producto o categoría..."
                            class="rounded-2xl border border-gray-200 bg-gray-50 py-2.5 pr-4 pl-9 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        />
                        <mat-icon
                            svgIcon="search"
                            class="pointer-events-none absolute top-3 left-3 size-4 text-gray-400"
                        />
                    </div>
                    <button
                        type="button"
                        (click)="openDialog(null)"
                        class="flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
                    >
                        <mat-icon svgIcon="plus" class="size-4" />
                        <span>Nuevo Lote</span>
                    </button>
                </div>
            </div>

            <div
                class="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
                <div class="overflow-x-auto">
                    <table class="w-full text-left text-sm">
                        <thead
                            class="border-b border-gray-200 bg-gray-50 text-xs font-bold text-gray-500 uppercase dark:border-zinc-800 dark:bg-zinc-950"
                        >
                            <tr>
                                <th class="px-6 py-4">Producto</th>
                                <th class="px-6 py-4">Categoría / Unidad</th>
                                <th class="px-6 py-4">Stock</th>
                                <th class="px-6 py-4">Caducidad</th>
                                <th class="px-6 py-4">Prioridad</th>
                                <th class="px-6 py-4 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody
                            class="divide-y divide-gray-100 dark:divide-zinc-800"
                        >
                            @for (item of filtered(); track item.id) {
                                <tr
                                    class="hover:bg-gray-50/70 dark:hover:bg-zinc-800/40"
                                >
                                    <td class="px-6 py-4">
                                        <div
                                            class="font-semibold text-gray-900 dark:text-gray-100"
                                        >
                                            {{ item.product.name }}
                                        </div>
                                        <div class="text-xs text-gray-500">
                                            $ {{ formatPrice(item.product.price) }}
                                        </div>
                                    </td>
                                    <td
                                        class="px-6 py-4 text-gray-600 dark:text-gray-300"
                                    >
                                        <span>{{ item.product.category.name }}</span>
                                        <span class="mx-1.5 text-gray-400">·</span>
                                        <span>{{ item.product.unit.name }}</span>
                                    </td>
                                    <td class="px-6 py-4">
                                        <span
                                            class="font-bold"
                                            [class]="
                                                item.stock > 0
                                                    ? 'text-gray-900 dark:text-gray-100'
                                                    : 'text-red-600 dark:text-red-400'
                                            "
                                        >
                                            {{ item.stock }}
                                        </span>
                                    </td>
                                    <td
                                        class="px-6 py-4 text-gray-600 dark:text-gray-300"
                                    >
                                        {{ formatDate(item.expirationDate) }}
                                    </td>
                                    <td class="px-6 py-4">
                                        <span
                                            class="inline-flex rounded-full px-3 py-1 text-xs font-bold"
                                            [class]="expiryBadgeClass(item)"
                                        >
                                            {{ expiryLabel(item) }}
                                        </span>
                                    </td>
                                    <td class="px-6 py-4 text-right">
                                        <div
                                            class="inline-flex items-center gap-2"
                                        >
                                            <button
                                                type="button"
                                                (click)="openDialog(item)"
                                                class="cursor-pointer rounded-xl border border-gray-200 p-2 text-gray-600 hover:bg-gray-100 dark:border-zinc-700 dark:text-gray-300 dark:hover:bg-zinc-800"
                                                aria-label="Editar lote"
                                                title="Editar"
                                            >
                                                <mat-icon
                                                    svgIcon="pencil"
                                                    class="size-4"
                                                />
                                            </button>
                                            <button
                                                type="button"
                                                (click)="remove(item)"
                                                class="cursor-pointer rounded-xl border border-gray-200 p-2 text-red-600 hover:bg-red-50 dark:border-zinc-700 dark:hover:bg-red-950/30"
                                                aria-label="Eliminar lote"
                                                title="Eliminar"
                                            >
                                                <mat-icon
                                                    svgIcon="trash-2"
                                                    class="size-4"
                                                />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            } @empty {
                                <tr>
                                    <td
                                        colspan="6"
                                        class="px-6 py-10 text-center text-sm text-gray-400"
                                    >
                                        {{
                                            loading()
                                                ? 'Cargando inventario...'
                                                : 'No hay lotes registrados en inventario.'
                                        }}
                                    </td>
                                </tr>
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `,
})
export default class InventoryPageComponent implements OnInit {
    private readonly _inventoryService = inject(InventoryService);
    private readonly _productsService = inject(ProductsService);
    private readonly _dialog = inject(MatDialog);
    protected readonly items = signal<InventoryItem[]>([]);
    protected readonly products = signal<Product[]>([]);
    protected readonly loading = signal(false);
    protected readonly search = signal('');
    protected readonly filtered = computed(() => {
        const term = this.search().trim().toLowerCase();
        if (!term) {
            return this.items();
        }
        return this.items().filter(
            (inv) =>
                inv.product.name.toLowerCase().includes(term) ||
                inv.product.category.name.toLowerCase().includes(term) ||
                inv.product.unit.name.toLowerCase().includes(term),
        );
    });

    ngOnInit(): void {
        void this.load();
    }

    protected formatPrice(price: string): string {
        const parsed = Number(price);
        return Number.isFinite(parsed) ? parsed.toFixed(2) : price;
    }

    protected formatDate(date: string | null): string {
        if (!date) {
            return 'Sin caducidad';
        }
        return date.slice(0, 10);
    }

    protected expiryLabel(item: InventoryItem): string {
        if (!item.product.isPerishable || item.daysToExpire === null) {
            return 'No perecible';
        }
        if (item.daysToExpire < 0) {
            return `Vencido (${Math.abs(item.daysToExpire)}d)`;
        }
        if (item.daysToExpire === 0) {
            return 'Vence hoy';
        }
        if (item.daysToExpire <= 3) {
            return `Pronta (${item.daysToExpire}d)`;
        }
        if (item.daysToExpire <= 7) {
            return `Media (${item.daysToExpire}d)`;
        }
        return `Normal (${item.daysToExpire}d)`;
    }

    protected expiryBadgeClass(item: InventoryItem): string {
        if (!item.product.isPerishable || item.daysToExpire === null) {
            return 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300';
        }
        if (item.daysToExpire <= 0) {
            return 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300';
        }
        if (item.daysToExpire <= 3) {
            return 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300';
        }
        if (item.daysToExpire <= 7) {
            return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
        }
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    }

    protected async load(): Promise<void> {
        this.loading.set(true);
        try {
            const [inventory, products] = await Promise.all([
                firstValueFrom(this._inventoryService.getAll()),
                firstValueFrom(this._productsService.getAll()),
            ]);
            this.items.set(inventory);
            this.products.set(products);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.loading.set(false);
        }
    }

    protected openDialog(item: InventoryItem | null): void {
        const data: InventoryDialogData = {
            item,
            products: this.products(),
        };
        const ref = this._dialog.open(InventoryDialogComponent, {
            width: '520px',
            maxWidth: '95vw',
            data,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess(
                    item
                        ? 'Lote actualizado en inventario.'
                        : 'Lote registrado en inventario.',
                );
                void this.load();
            }
        });
    }

    protected async remove(item: InventoryItem): Promise<void> {
        const ok = await SwalAlertService.confirm(
            'Eliminar lote',
            `¿Deseas eliminar el lote de "${item.product.name}" (${item.stock} u.)?`,
            'Sí, eliminar',
        );
        if (!ok) {
            return;
        }
        try {
            await firstValueFrom(this._inventoryService.remove(item.id));
            void SwalAlertService.showSuccess('Lote eliminado.');
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }
}
