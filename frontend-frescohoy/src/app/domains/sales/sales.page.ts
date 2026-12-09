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
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type { InventoryItem } from '@/app/core/services/inventory.service';
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import type {
    CreateSalePayload,
    Sale,
    SalePreviewResult,
} from '@/app/core/services/sales.service';
import { InventoryService } from '@/app/core/services/inventory.service';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { SalesService } from '@/app/core/services/sales.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

type CartLine = {
    inventoryId: string;
    key: number;
    quantity: number;
};

@Component({
    selector: 'app-sales-page',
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
                        Punto de Venta y Simulador
                    </div>
                    <h1
                        class="text-2xl font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        Ventas y Descuentos
                    </h1>
                </div>
                <button
                    type="button"
                    (click)="loadAll()"
                    [disabled]="loading()"
                    class="flex cursor-pointer items-center gap-2 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-gray-200"
                >
                    <mat-icon svgIcon="refresh-cw" class="size-4" />
                    <span>Actualizar datos</span>
                </button>
            </div>

            <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section
                    class="flex flex-col gap-5 rounded-3xl border border-gray-200 bg-white p-6 shadow-xs lg:col-span-6 dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <div class="flex items-center justify-between">
                        <h2
                            class="flex items-center gap-2 text-lg font-extrabold text-gray-900 dark:text-gray-100"
                        >
                            <mat-icon
                                svgIcon="shopping-cart"
                                class="size-5 text-emerald-600"
                            />
                            <span>Armar Carrito</span>
                        </h2>
                        <button
                            type="button"
                            (click)="addLine()"
                            class="flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                        >
                            <mat-icon svgIcon="plus" class="size-4" />
                            <span>Agregar producto</span>
                        </button>
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="salePaymentMethodSelect"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Método de pago *
                        </label>
                        <select
                            id="salePaymentMethodSelect"
                            name="paymentMethodId"
                            [ngModel]="paymentMethodId()"
                            (ngModelChange)="onPaymentMethodChange($event)"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        >
                            <option value="" disabled>
                                Selecciona un método de pago
                            </option>
                            @for (pm of activePaymentMethods(); track pm.id) {
                                <option [value]="pm.id">{{ pm.name }}</option>
                            }
                        </select>
                    </div>

                    <div class="flex flex-col gap-3">
                        @for (line of cartLines(); track line.key) {
                            <div
                                class="grid grid-cols-1 gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 p-3 sm:grid-cols-12 dark:border-zinc-800 dark:bg-zinc-950/60"
                            >
                                <div class="flex flex-col gap-1 sm:col-span-8">
                                    <label
                                        [attr.for]="'lineInv-' + line.key"
                                        class="px-1 text-[11px] font-bold text-gray-500 uppercase"
                                    >
                                        Lote / Producto
                                    </label>
                                    <select
                                        [id]="'lineInv-' + line.key"
                                        [ngModel]="line.inventoryId"
                                        (ngModelChange)="
                                            updateLineInventory(
                                                line.key,
                                                $event
                                            )
                                        "
                                        class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-900"
                                    >
                                        <option value="" disabled>
                                            Selecciona producto disponible...
                                        </option>
                                        @for (
                                            inv of availableInventory();
                                            track inv.id
                                        ) {
                                            <option [value]="inv.id">
                                                {{ formatInventoryOption(inv) }}
                                            </option>
                                        }
                                    </select>
                                </div>

                                <div class="flex flex-col gap-1 sm:col-span-3">
                                    <label
                                        [attr.for]="'lineQty-' + line.key"
                                        class="px-1 text-[11px] font-bold text-gray-500 uppercase"
                                    >
                                        Cant.
                                    </label>
                                    <input
                                        [id]="'lineQty-' + line.key"
                                        type="number"
                                        min="1"
                                        step="1"
                                        [ngModel]="line.quantity"
                                        (ngModelChange)="
                                            updateLineQuantity(line.key, $event)
                                        "
                                        class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-900"
                                    />
                                </div>

                                <div class="flex items-end justify-end sm:col-span-1">
                                    <button
                                        type="button"
                                        (click)="removeLine(line.key)"
                                        [disabled]="cartLines().length <= 1"
                                        class="cursor-pointer rounded-xl border border-gray-200 p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:hover:bg-red-950/30"
                                        aria-label="Quitar línea"
                                        title="Quitar"
                                    >
                                        <mat-icon
                                            svgIcon="trash-2"
                                            class="size-4"
                                        />
                                    </button>
                                </div>
                            </div>
                        }
                    </div>

                    <div
                        class="flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-4 dark:border-zinc-800"
                    >
                        <button
                            type="button"
                            (click)="runPreview()"
                            [disabled]="submitting()"
                            class="flex cursor-pointer items-center gap-2 rounded-2xl border border-emerald-600 px-5 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                        >
                            <mat-icon svgIcon="calculator" class="size-4" />
                            <span>Previsualizar Descuentos</span>
                        </button>
                        <button
                            type="button"
                            (click)="confirmSale()"
                            [disabled]="submitting()"
                            class="flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                        >
                            <mat-icon svgIcon="check" class="size-4" />
                            <span>Confirmar Venta</span>
                        </button>
                    </div>
                </section>

                <section
                    class="flex flex-col gap-4 rounded-3xl border border-gray-200 bg-white p-6 shadow-xs lg:col-span-6 dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <h2
                        class="flex items-center gap-2 text-lg font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        <mat-icon
                            svgIcon="percent"
                            class="size-5 text-emerald-600"
                        />
                        <span>Simulación de Reglas y Totales</span>
                    </h2>

                    @if (preview(); as sim) {
                        <div class="flex flex-col gap-3">
                            <div
                                class="flex items-center justify-between rounded-2xl bg-gray-50 px-4 py-2.5 text-xs font-bold text-gray-600 dark:bg-zinc-950 dark:text-gray-300"
                            >
                                <span>MÉTODO DE PAGO SELECCIONADO</span>
                                <span
                                    class="text-sm font-extrabold text-gray-900 dark:text-gray-100"
                                >
                                    {{ sim.paymentMethod.name }}
                                </span>
                            </div>

                            <div class="flex flex-col gap-2">
                                @for (
                                    row of sim.items;
                                    track row.inventoryId
                                ) {
                                    <div
                                        class="flex flex-col gap-1.5 rounded-2xl border border-gray-100 p-3.5 dark:border-zinc-800"
                                    >
                                        <div
                                            class="flex items-start justify-between gap-3"
                                        >
                                            <div>
                                                <div
                                                    class="font-bold text-gray-900 dark:text-gray-100"
                                                >
                                                    {{ row.productName }}
                                                    <span
                                                        class="text-xs font-medium text-gray-500"
                                                    >
                                                        x{{ row.quantity }}
                                                    </span>
                                                </div>
                                                <div
                                                    class="text-xs text-gray-500"
                                                >
                                                    {{ row.categoryName }} ·
                                                    {{ row.unitName }} · $
                                                    {{
                                                        formatMoney(
                                                            row.unitPrice
                                                        )
                                                    }}
                                                    c/u
                                                    @if (
                                                        row.daysToExpire !==
                                                        null
                                                    ) {
                                                        · Caduca en
                                                        {{ row.daysToExpire }}d
                                                    }
                                                </div>
                                            </div>
                                            <div class="text-right">
                                                <div
                                                    class="font-extrabold text-gray-900 dark:text-gray-100"
                                                >
                                                    $
                                                    {{
                                                        formatMoney(
                                                            row.lineTotal
                                                        )
                                                    }}
                                                </div>
                                                @if (
                                                    hasDiscount(
                                                        row.discountPercent
                                                    )
                                                ) {
                                                    <div
                                                        class="text-xs font-bold text-emerald-600 dark:text-emerald-400"
                                                    >
                                                        -{{
                                                            row.discountPercent
                                                        }}% (-$
                                                        {{
                                                            formatMoney(
                                                                row.discountApplied
                                                            )
                                                        }})
                                                    </div>
                                                }
                                            </div>
                                        </div>

                                        <div>
                                            @if (row.appliedRuleName) {
                                                <span
                                                    class="inline-flex rounded-xl bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                                >
                                                    Regla:
                                                    {{ row.appliedRuleName }}
                                                </span>
                                            } @else {
                                                <span
                                                    class="inline-flex rounded-xl bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-500 dark:bg-zinc-800 dark:text-gray-400"
                                                >
                                                    Sin regla aplicable
                                                </span>
                                            }
                                        </div>
                                    </div>
                                }
                            </div>

                            <div
                                class="mt-2 flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30"
                            >
                                <div
                                    class="flex justify-between text-sm text-gray-600 dark:text-gray-300"
                                >
                                    <span>Subtotal</span>
                                    <span>$ {{ formatMoney(sim.subtotal) }}</span>
                                </div>
                                <div
                                    class="flex justify-between text-sm font-bold text-emerald-700 dark:text-emerald-400"
                                >
                                    <span>Descuento total</span>
                                    <span>
                                        -$ {{ formatMoney(sim.totalDiscount) }}
                                    </span>
                                </div>
                                <div
                                    class="flex justify-between border-t border-emerald-200 pt-2 text-lg font-extrabold text-gray-900 dark:border-emerald-900/60 dark:text-gray-100"
                                >
                                    <span>Total a pagar</span>
                                    <span>$ {{ formatMoney(sim.total) }}</span>
                                </div>
                            </div>
                        </div>
                    } @else {
                        <div
                            class="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-400 dark:border-zinc-800"
                        >
                            <mat-icon
                                svgIcon="calculator"
                                class="mb-2 size-8 text-gray-300 dark:text-zinc-700"
                            />
                            <p>
                                Selecciona productos y método de pago, luego
                                pulsa
                                <strong>Previsualizar Descuentos</strong>
                                para ver qué reglas se aplican antes de
                                confirmar la venta.
                            </p>
                        </div>
                    }
                </section>
            </div>

            <section
                class="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
                <div
                    class="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-zinc-800"
                >
                    <h2
                        class="flex items-center gap-2 text-lg font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        <mat-icon
                            svgIcon="receipt"
                            class="size-5 text-emerald-600"
                        />
                        <span>Historial de Ventas</span>
                    </h2>
                    <span class="text-xs font-bold text-gray-400">
                        {{ sales().length }} registradas
                    </span>
                </div>

                <div class="overflow-x-auto">
                    <table class="w-full text-left text-sm">
                        <thead
                            class="border-b border-gray-200 bg-gray-50 text-xs font-bold text-gray-500 uppercase dark:border-zinc-800 dark:bg-zinc-950"
                        >
                            <tr>
                                <th class="px-6 py-4">Fecha</th>
                                <th class="px-6 py-4">Usuario</th>
                                <th class="px-6 py-4">Pago</th>
                                <th class="px-6 py-4">Detalle de Productos</th>
                                <th class="px-6 py-4 text-right">Subtotal</th>
                                <th class="px-6 py-4 text-right">Descuento</th>
                                <th class="px-6 py-4 text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody
                            class="divide-y divide-gray-100 dark:divide-zinc-800"
                        >
                            @for (sale of sales(); track sale.id) {
                                <tr
                                    class="align-top hover:bg-gray-50/70 dark:hover:bg-zinc-800/40"
                                >
                                    <td
                                        class="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-300"
                                    >
                                        {{ formatDateTime(sale.createdAt) }}
                                    </td>
                                    <td
                                        class="px-6 py-4 text-gray-700 dark:text-gray-200"
                                    >
                                        {{ sale.user?.fullName ?? '—' }}
                                    </td>
                                    <td class="px-6 py-4">
                                        <span
                                            class="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700 dark:bg-zinc-800 dark:text-gray-200"
                                        >
                                            {{ sale.paymentMethod.name }}
                                        </span>
                                    </td>
                                    <td class="px-6 py-4">
                                        <div class="flex flex-col gap-1">
                                            @for (
                                                si of sale.items;
                                                track si.id
                                            ) {
                                                <div class="text-xs">
                                                    <span class="font-semibold">
                                                        {{
                                                            si.inventory.product
                                                                .name
                                                        }}
                                                    </span>
                                                    <span class="text-gray-500">
                                                        x{{ si.quantity }} ($
                                                        {{
                                                            formatMoney(
                                                                si.unitPrice
                                                            )
                                                        }})
                                                    </span>
                                                    @if (
                                                        hasDiscount(
                                                            si.discountPercent
                                                        )
                                                    ) {
                                                        <span
                                                            class="ml-1 font-bold text-emerald-600 dark:text-emerald-400"
                                                        >
                                                            -{{
                                                                si.discountPercent
                                                            }}%
                                                        </span>
                                                    }
                                                </div>
                                            }
                                        </div>
                                    </td>
                                    <td
                                        class="px-6 py-4 text-right text-gray-600 dark:text-gray-300"
                                    >
                                        $ {{ formatMoney(sale.subtotal) }}
                                    </td>
                                    <td
                                        class="px-6 py-4 text-right font-semibold text-emerald-600 dark:text-emerald-400"
                                    >
                                        -$ {{ formatMoney(sale.totalDiscount) }}
                                    </td>
                                    <td
                                        class="px-6 py-4 text-right font-extrabold text-gray-900 dark:text-gray-100"
                                    >
                                        $ {{ formatMoney(sale.total) }}
                                    </td>
                                </tr>
                            } @empty {
                                <tr>
                                    <td
                                        colspan="7"
                                        class="px-6 py-10 text-center text-sm text-gray-400"
                                    >
                                        {{
                                            loading()
                                                ? 'Cargando historial de ventas...'
                                                : 'Todavía no hay ventas registradas.'
                                        }}
                                    </td>
                                </tr>
                            }
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    `,
})
export default class SalesPageComponent implements OnInit {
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

    protected hasDiscount(percent: string): boolean {
        return Number(percent) > 0;
    }

    protected formatDateTime(iso: string): string {
        if (!iso) {
            return '—';
        }
        return iso.replace('T', ' ').slice(0, 16);
    }

    protected formatInventoryOption(inv: InventoryItem): string {
        const base = `${inv.product.name} (${inv.product.unit.name}) · Stock: ${inv.stock} · $ ${this.formatMoney(inv.product.price)}`;
        if (inv.product.isPerishable && inv.daysToExpire !== null) {
            return `${base} · Caduca: ${inv.daysToExpire}d`;
        }
        return base;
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
