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
    DiscountRule,
    DiscountRulePayload,
} from '@/app/core/services/discount-rules.service';
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import type { Unit } from '@/app/core/services/units.service';
import { DiscountRulesService } from '@/app/core/services/discount-rules.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

export type DiscountRuleDialogData = {
    categories: Category[];
    paymentMethods: PaymentMethod[];
    rule: DiscountRule | null;
    units: Unit[];
};

@Component({
    selector: 'app-discount-rule-dialog',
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
                        Reglas de Negocio
                    </div>
                    <h2
                        class="text-xl font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        {{
                            existing
                                ? 'Editar Regla de Descuento'
                                : 'Nueva Regla de Descuento'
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
                <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div class="flex flex-col gap-1.5 sm:col-span-2">
                        <label
                            for="ruleNameInput"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Nombre de la regla *
                        </label>
                        <input
                            id="ruleNameInput"
                            name="name"
                            type="text"
                            required
                            maxlength="120"
                            [ngModel]="name()"
                            (ngModelChange)="name.set($event)"
                            placeholder="Ej. >3 cajas con Tarjeta"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        />
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="rulePercentInput"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Descuento (%) *
                        </label>
                        <input
                            id="rulePercentInput"
                            name="discountPercent"
                            type="number"
                            required
                            min="0.01"
                            max="100"
                            step="0.01"
                            [ngModel]="discountPercent()"
                            (ngModelChange)="discountPercent.set($event)"
                            placeholder="Ej. 15"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        />
                    </div>
                </div>

                <div
                    class="rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-300"
                >
                    Deja en "Cualquiera" o vacío los criterios que no apliquen.
                    Si un producto cumple todos los criterios configurados, se
                    le aplicará el mayor descuento disponible.
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div class="flex flex-col gap-1.5">
                        <label
                            for="ruleCategorySelect"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Categoría
                        </label>
                        <select
                            id="ruleCategorySelect"
                            name="categoryId"
                            [ngModel]="categoryId()"
                            (ngModelChange)="categoryId.set($event)"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        >
                            <option value="">Cualquiera</option>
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
                            for="ruleUnitSelect"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Unidad
                        </label>
                        <select
                            id="ruleUnitSelect"
                            name="unitId"
                            [ngModel]="unitId()"
                            (ngModelChange)="unitId.set($event)"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        >
                            <option value="">Cualquiera</option>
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

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="rulePaymentSelect"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Método de pago
                        </label>
                        <select
                            id="rulePaymentSelect"
                            name="paymentMethodId"
                            [ngModel]="paymentMethodId()"
                            (ngModelChange)="paymentMethodId.set($event)"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        >
                            <option value="">Cualquiera</option>
                            @for (pm of data.paymentMethods; track pm.id) {
                                @if (pm.isActive || pm.id === paymentMethodId()) {
                                    <option [value]="pm.id">
                                        {{ pm.name }}
                                        {{ !pm.isActive ? '(Inactivo)' : '' }}
                                    </option>
                                }
                            }
                        </select>
                    </div>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div class="flex flex-col gap-1.5">
                        <label
                            for="ruleMinQtyInput"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Cantidad mínima
                        </label>
                        <input
                            id="ruleMinQtyInput"
                            name="minQuantity"
                            type="number"
                            min="1"
                            step="1"
                            [ngModel]="minQuantity()"
                            (ngModelChange)="minQuantity.set($event)"
                            placeholder="Sin mínimo"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        />
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="ruleMaxDaysInput"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Máx. días para caducar
                        </label>
                        <input
                            id="ruleMaxDaysInput"
                            name="maxDaysToExpire"
                            type="number"
                            min="0"
                            step="1"
                            [ngModel]="maxDaysToExpire()"
                            (ngModelChange)="maxDaysToExpire.set($event)"
                            placeholder="Sin límite de días"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        />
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
export class DiscountRuleDialogComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<DiscountRuleDialogComponent>,
    );
    private readonly _service = inject(DiscountRulesService);
    protected readonly data = inject<DiscountRuleDialogData>(MAT_DIALOG_DATA);
    protected readonly existing = this.data.rule;
    protected readonly name = signal(this.existing?.name ?? '');
    protected readonly discountPercent = signal<number | string>(
        this.existing ? Number(this.existing.discountPercent) : '',
    );
    protected readonly categoryId = signal(this.existing?.categoryId ?? '');
    protected readonly unitId = signal(this.existing?.unitId ?? '');
    protected readonly paymentMethodId = signal(
        this.existing?.paymentMethodId ?? '',
    );
    protected readonly minQuantity = signal<number | string>(
        this.existing?.minQuantity ?? '',
    );
    protected readonly maxDaysToExpire = signal<number | string>(
        this.existing?.maxDaysToExpire ?? '',
    );
    protected readonly saving = signal(false);

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        const trimmedName = this.name().trim();
        const parsedPercent = Number(this.discountPercent());

        if (!trimmedName) {
            void SwalAlertService.showWarning(
                'El nombre de la regla es requerido.',
            );
            return;
        }
        if (
            !Number.isFinite(parsedPercent) ||
            parsedPercent <= 0 ||
            parsedPercent > 100
        ) {
            void SwalAlertService.showWarning(
                'El porcentaje de descuento debe ser mayor a 0 y máximo 100.',
            );
            return;
        }

        const minQtyRaw = this.minQuantity();
        const parsedMinQty =
            minQtyRaw === '' || minQtyRaw === null ? null : Number(minQtyRaw);
        if (
            parsedMinQty !== null &&
            (!Number.isInteger(parsedMinQty) || parsedMinQty < 1)
        ) {
            void SwalAlertService.showWarning(
                'La cantidad mínima debe ser un entero mayor o igual a 1.',
            );
            return;
        }

        const maxDaysRaw = this.maxDaysToExpire();
        const parsedMaxDays =
            maxDaysRaw === '' || maxDaysRaw === null
                ? null
                : Number(maxDaysRaw);
        if (
            parsedMaxDays !== null &&
            (!Number.isInteger(parsedMaxDays) || parsedMaxDays < 0)
        ) {
            void SwalAlertService.showWarning(
                'Los días máximos para caducar deben ser un entero mayor o igual a 0.',
            );
            return;
        }

        const payload: DiscountRulePayload = {
            name: trimmedName,
            discountPercent: parsedPercent,
            categoryId: this.categoryId() || null,
            unitId: this.unitId() || null,
            paymentMethodId: this.paymentMethodId() || null,
            minQuantity: parsedMinQty,
            maxDaysToExpire: parsedMaxDays,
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
