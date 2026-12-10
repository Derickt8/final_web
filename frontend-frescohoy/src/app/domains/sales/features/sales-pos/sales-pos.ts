import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type { InventoryItem } from '@/app/core/services/inventory.service';
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import type {
    CreateSalePayload,
    Sale,
    SalePreviewResult,
} from '@/app/core/services/sales.service';
import type { CartLine } from '@/app/domains/sales/models/cart-line.model';
import { InventoryService } from '@/app/core/services/inventory.service';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { SalesService } from '@/app/core/services/sales.service';
import { SalesCartComponent } from '@/app/domains/sales/ui/sales-cart/sales-cart';
import { SalesHistoryComponent } from '@/app/domains/sales/ui/sales-history/sales-history';
import { SalesPreviewComponent } from '@/app/domains/sales/ui/sales-preview/sales-preview';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-sales-pos',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatButtonModule,
        MatIconModule,
        SalesCartComponent,
        SalesPreviewComponent,
        SalesHistoryComponent,
    ],
    templateUrl: './sales-pos.html',
    styleUrl: './sales-pos.css',
})
export default class SalesPosComponent implements OnInit {
    private readonly _salesService = inject(SalesService);
    private readonly _inventoryService = inject(InventoryService);
    private readonly _paymentMethodsService = inject(PaymentMethodsService);
    private _nextKey = 2;

    protected readonly inventory = signal<InventoryItem[]>([]);
    protected readonly paymentMethods = signal<PaymentMethod[]>([]);
    protected readonly sales = signal<Sale[]>([]);
    protected readonly paymentMethodId = signal('');
    protected readonly cartLines = signal<CartLine[]>([
        { key: 1, inventoryId: '', quantity: 1 },
    ]);
    protected readonly preview = signal<SalePreviewResult | null>(null);
    protected readonly loading = signal(false);
    protected readonly submitting = signal(false);

    protected readonly activePaymentMethods = computed(() =>
        this.paymentMethods().filter((pm) => pm.isActive),
    );

    protected readonly availableInventory = computed(() =>
        this.inventory().filter((inv) => inv.stock > 0 && inv.product.isActive),
    );

    ngOnInit(): void {
        void this.loadAll();
    }

    protected formatMoney(val: string | number): string {
        const parsed = Number(val);
        return Number.isFinite(parsed) ? parsed.toFixed(2) : String(val);
    }

    protected async loadAll(): Promise<void> {
        this.loading.set(true);
        try {
            const [inventory, paymentMethods, sales] = await Promise.all([
                firstValueFrom(this._inventoryService.getAll()),
                firstValueFrom(this._paymentMethodsService.getAll()),
                firstValueFrom(this._salesService.getAll()),
            ]);
            this.inventory.set(inventory);
            this.paymentMethods.set(paymentMethods);
            this.sales.set(sales);

            const activePm = paymentMethods.filter((pm) => pm.isActive);
            if (!this.paymentMethodId() && activePm.length > 0) {
                this.paymentMethodId.set(activePm[0].id);
            }
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.loading.set(false);
        }
    }

    protected onPaymentMethodChange(id: string): void {
        this.paymentMethodId.set(id);
        this.preview.set(null);
    }

    protected addLine(): void {
        const key = this._nextKey++;
        this.cartLines.update((lines) => [
            ...lines,
            { key, inventoryId: '', quantity: 1 },
        ]);
        this.preview.set(null);
    }

    protected removeLine(key: number): void {
        this.cartLines.update((lines) => lines.filter((l) => l.key !== key));
        this.preview.set(null);
    }

    protected updateLineInventory(key: number, inventoryId: string): void {
        this.cartLines.update((lines) =>
            lines.map((l) => (l.key === key ? { ...l, inventoryId } : l)),
        );
        this.preview.set(null);
    }

    protected updateLineQuantity(key: number, rawQty: number | string): void {
        const quantity = Number(rawQty);
        this.cartLines.update((lines) =>
            lines.map((l) =>
                l.key === key
                    ? { ...l, quantity: Number.isFinite(quantity) ? quantity : 1 }
                    : l,
            ),
        );
        this.preview.set(null);
    }

    protected async runPreview(): Promise<void> {
        const payload = this._buildValidatedPayload();
        if (!payload) {
            return;
        }
        this.submitting.set(true);
        try {
            const res = await firstValueFrom(
                this._salesService.preview(payload),
            );
            this.preview.set(res);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.submitting.set(false);
        }
    }

    protected async confirmSale(): Promise<void> {
        const payload = this._buildValidatedPayload();
        if (!payload) {
            return;
        }
        const ok = await SwalAlertService.confirm(
            'Confirmar venta',
            'Se descontará el stock seleccionado del inventario y se registrará la venta. ¿Deseas continuar?',
            'Sí, registrar venta',
        );
        if (!ok) {
            return;
        }
        this.submitting.set(true);
        try {
            const created = await firstValueFrom(
                this._salesService.create(payload),
            );
            void SwalAlertService.showSuccess(
                `Venta registrada por $ ${this.formatMoney(created.total)} (Descuento: $ ${this.formatMoney(created.totalDiscount)}).`,
            );
            this.preview.set(null);
            this.cartLines.set([
                { key: this._nextKey++, inventoryId: '', quantity: 1 },
            ]);
            await this.loadAll();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.submitting.set(false);
        }
    }

    private _buildValidatedPayload(): CreateSalePayload | null {
        if (!this.paymentMethodId()) {
            void SwalAlertService.showWarning(
                'Selecciona un método de pago.',
            );
            return null;
        }
        const lines = this.cartLines();
        if (lines.length === 0) {
            void SwalAlertService.showWarning(
                'Agrega al menos un producto al carrito.',
            );
            return null;
        }

        const seen = new Set<string>();
        const items: { inventoryId: string; quantity: number }[] = [];

        for (const line of lines) {
            if (!line.inventoryId) {
                void SwalAlertService.showWarning(
                    'Selecciona un producto en todas las filas del carrito.',
                );
                return null;
            }
            if (seen.has(line.inventoryId)) {
                void SwalAlertService.showWarning(
                    'No repitas el mismo lote en dos filas; ajusta la cantidad en una sola fila.',
                );
                return null;
            }
            if (!Number.isInteger(line.quantity) || line.quantity < 1) {
                void SwalAlertService.showWarning(
                    'Todas las cantidades deben ser enteros mayores a 0.',
                );
                return null;
            }
            seen.add(line.inventoryId);
            items.push({
                inventoryId: line.inventoryId,
                quantity: line.quantity,
            });
        }

        return {
            paymentMethodId: this.paymentMethodId(),
            items,
        };
    }
}
