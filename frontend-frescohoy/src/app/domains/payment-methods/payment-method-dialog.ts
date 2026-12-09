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
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-payment-method-dialog',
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
                            existing
                                ? 'Editar Método de Pago'
                                : 'Nuevo Método de Pago'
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
                        for="paymentMethodNameInput"
                        class="px-1 text-xs font-bold text-gray-500 uppercase"
                    >
                        Nombre *
                    </label>
                    <input
                        id="paymentMethodNameInput"
                        name="name"
                        type="text"
                        required
                        maxlength="100"
                        [ngModel]="name()"
                        (ngModelChange)="name.set($event)"
                        placeholder="Ej. Efectivo, Tarjeta, Transferencia..."
                        class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                    />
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
export class PaymentMethodDialogComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<PaymentMethodDialogComponent>,
    );
    private readonly _service = inject(PaymentMethodsService);
    protected readonly existing = inject<PaymentMethod | null>(
        MAT_DIALOG_DATA,
        { optional: true },
    );
    protected readonly name = signal(this.existing?.name ?? '');
    protected readonly saving = signal(false);

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        const trimmed = this.name().trim();
        if (!trimmed) {
            void SwalAlertService.showWarning('El nombre es requerido.');
            return;
        }
        this.saving.set(true);
        try {
            if (this.existing) {
                await firstValueFrom(
                    this._service.update(this.existing.id, { name: trimmed }),
                );
            } else {
                await firstValueFrom(this._service.create({ name: trimmed }));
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
