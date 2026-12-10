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
import type {
    CreateInventoryDialogData,
    EditInventoryDialogData,
} from '@/app/domains/inventory/utils/inventory-form.helper';
import { InventoryService } from '@/app/core/services/inventory.service';
import { ProductsService } from '@/app/core/services/products.service';
import { CreateInventoryComponent } from '@/app/domains/inventory/features/create-inventory/create-inventory';
import { EditInventoryComponent } from '@/app/domains/inventory/features/edit-inventory/edit-inventory';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-inventory',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './list-inventory.html',
    styleUrl: './list-inventory.css',
})
export default class ListInventoryComponent implements OnInit {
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

    protected openCreate(): void {
        const data: CreateInventoryDialogData = {
            products: this.products(),
        };
        const ref = this._dialog.open(CreateInventoryComponent, {
            width: '520px',
            maxWidth: '95vw',
            data,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess(
                    'Lote registrado en inventario.',
                );
                void this.load();
            }
        });
    }

    protected openEdit(item: InventoryItem): void {
        const data: EditInventoryDialogData = {
            item,
            products: this.products(),
        };
        const ref = this._dialog.open(EditInventoryComponent, {
            width: '520px',
            maxWidth: '95vw',
            data,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess(
                    'Lote actualizado en inventario.',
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
