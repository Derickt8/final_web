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
import type { Category } from '@/app/core/services/categories.service';
import type { DiscountRule } from '@/app/core/services/discount-rules.service';
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import type { Unit } from '@/app/core/services/units.service';
import { CategoriesService } from '@/app/core/services/categories.service';
import { DiscountRulesService } from '@/app/core/services/discount-rules.service';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { UnitsService } from '@/app/core/services/units.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';
import type { DiscountRuleDialogData } from './discount-rule-dialog';
import { DiscountRuleDialogComponent } from './discount-rule-dialog';

@Component({
    selector: 'app-discount-rules-page',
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
                        Reglas de Negocio
                    </div>
                    <h1
                        class="text-2xl font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        Reglas de Descuento
                    </h1>
                </div>
                <div class="flex flex-wrap items-center gap-3">
                    <div class="relative">
                        <label for="searchDiscountRules" class="sr-only">
                            Buscar regla de descuento
                        </label>
                        <input
                            id="searchDiscountRules"
                            type="text"
                            [ngModel]="search()"
                            (ngModelChange)="search.set($event)"
                            placeholder="Buscar regla o condición..."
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
                        <span>Nueva Regla</span>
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
                                <th class="px-6 py-4">Regla</th>
                                <th class="px-6 py-4">Descuento</th>
                                <th class="px-6 py-4">Condiciones</th>
                                <th class="px-6 py-4">Estado</th>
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
                                    <td
                                        class="px-6 py-4 font-semibold text-gray-900 dark:text-gray-100"
                                    >
                                        {{ item.name }}
                                    </td>
                                    <td class="px-6 py-4">
                                        <span
                                            class="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                        >
                                            -{{ item.discountPercent }}%
                                        </span>
                                    </td>
                                    <td class="px-6 py-4">
                                        <div class="flex flex-wrap gap-1.5">
                                            @for (
                                                cond of formatConditions(item);
                                                track cond
                                            ) {
                                                <span
                                                    class="inline-flex rounded-xl bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-zinc-800 dark:text-gray-300"
                                                >
                                                    {{ cond }}
                                                </span>
                                            }
                                        </div>
                                    </td>
                                    <td class="px-6 py-4">
                                        <span
                                            class="inline-flex rounded-full px-3 py-1 text-xs font-bold"
                                            [class]="
                                                item.isActive
                                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                    : 'bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-400'
                                            "
                                        >
                                            {{
                                                item.isActive
                                                    ? 'Activa'
                                                    : 'Inactiva'
                                            }}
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
                                                aria-label="Editar regla"
                                                title="Editar"
                                            >
                                                <mat-icon
                                                    svgIcon="pencil"
                                                    class="size-4"
                                                />
                                            </button>
                                            <button
                                                type="button"
                                                (click)="toggleStatus(item)"
                                                class="cursor-pointer rounded-xl border border-gray-200 p-2 text-amber-600 hover:bg-amber-50 dark:border-zinc-700 dark:hover:bg-amber-950/30"
                                                aria-label="Cambiar estado"
                                                title="Activar / Desactivar"
                                            >
                                                <mat-icon
                                                    svgIcon="power"
                                                    class="size-4"
                                                />
                                            </button>
                                            <button
                                                type="button"
                                                (click)="remove(item)"
                                                class="cursor-pointer rounded-xl border border-gray-200 p-2 text-red-600 hover:bg-red-50 dark:border-zinc-700 dark:hover:bg-red-950/30"
                                                aria-label="Eliminar regla"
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
                                        colspan="5"
                                        class="px-6 py-10 text-center text-sm text-gray-400"
                                    >
                                        {{
                                            loading()
                                                ? 'Cargando reglas de descuento...'
                                                : 'No hay reglas de descuento registradas.'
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
export default class DiscountRulesPageComponent implements OnInit {
    private readonly _rulesService = inject(DiscountRulesService);
    private readonly _categoriesService = inject(CategoriesService);
    private readonly _unitsService = inject(UnitsService);
    private readonly _paymentMethodsService = inject(PaymentMethodsService);
    private readonly _dialog = inject(MatDialog);
    protected readonly items = signal<DiscountRule[]>([]);
    protected readonly categories = signal<Category[]>([]);
    protected readonly units = signal<Unit[]>([]);
    protected readonly paymentMethods = signal<PaymentMethod[]>([]);
    protected readonly loading = signal(false);
    protected readonly search = signal('');
    protected readonly filtered = computed(() => {
        const term = this.search().trim().toLowerCase();
        if (!term) {
            return this.items();
        }
        return this.items().filter(
            (r) =>
                r.name.toLowerCase().includes(term) ||
                (r.category?.name.toLowerCase().includes(term) ?? false) ||
                (r.unit?.name.toLowerCase().includes(term) ?? false) ||
                (r.paymentMethod?.name.toLowerCase().includes(term) ?? false),
        );
    });

    ngOnInit(): void {
        void this.load();
    }

    protected formatConditions(rule: DiscountRule): string[] {
        const list: string[] = [];
        if (rule.category) {
            list.push(`Categoría: ${rule.category.name}`);
        }
        if (rule.unit) {
            list.push(`Unidad: ${rule.unit.name}`);
        }
        if (rule.paymentMethod) {
            list.push(`Pago: ${rule.paymentMethod.name}`);
        }
        if (rule.minQuantity !== null) {
            list.push(`Mín. cant: ${rule.minQuantity}`);
        }
        if (rule.maxDaysToExpire !== null) {
            list.push(`Caduca <= ${rule.maxDaysToExpire}d`);
        }
        if (list.length === 0) {
            list.push('Aplica a todos los productos');
        }
        return list;
    }

    protected async load(): Promise<void> {
        this.loading.set(true);
        try {
            const [rules, categories, units, paymentMethods] =
                await Promise.all([
                    firstValueFrom(this._rulesService.getAll()),
                    firstValueFrom(this._categoriesService.getAll()),
                    firstValueFrom(this._unitsService.getAll()),
                    firstValueFrom(this._paymentMethodsService.getAll()),
                ]);
            this.items.set(rules);
            this.categories.set(categories);
            this.units.set(units);
            this.paymentMethods.set(paymentMethods);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.loading.set(false);
        }
    }

    protected openDialog(rule: DiscountRule | null): void {
        const data: DiscountRuleDialogData = {
            rule,
            categories: this.categories(),
            units: this.units(),
            paymentMethods: this.paymentMethods(),
        };
        const ref = this._dialog.open(DiscountRuleDialogComponent, {
            width: '620px',
            maxWidth: '95vw',
            data,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess(
                    rule ? 'Regla actualizada.' : 'Regla creada.',
                );
                void this.load();
            }
        });
    }

    protected async toggleStatus(item: DiscountRule): Promise<void> {
        try {
            await firstValueFrom(
                this._rulesService.changeStatus(item.id, !item.isActive),
            );
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected async remove(item: DiscountRule): Promise<void> {
        const ok = await SwalAlertService.confirm(
            'Eliminar regla',
            `¿Deseas eliminar "${item.name}"?`,
            'Sí, eliminar',
        );
        if (!ok) {
            return;
        }
        try {
            await firstValueFrom(this._rulesService.remove(item.id));
            void SwalAlertService.showSuccess('Regla eliminada.');
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }
}
