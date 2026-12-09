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
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';
import { PaymentMethodDialogComponent } from './payment-method-dialog';

@Component({
    selector: 'app-payment-methods-page',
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
                        Catálogos
                    </div>
                    <h1
                        class="text-2xl font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        Métodos de Pago
                    </h1>
                </div>
                <div class="flex flex-wrap items-center gap-3">
                    <div class="relative">
                        <label for="searchPaymentMethods" class="sr-only">
                            Buscar método de pago
                        </label>
                        <input
                            id="searchPaymentMethods"
                            type="text"
                            [ngModel]="search()"
                            (ngModelChange)="search.set($event)"
                            placeholder="Buscar método..."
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
                        <span>Nuevo Método</span>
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
                                <th class="px-6 py-4">Nombre</th>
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
                                            class="inline-flex rounded-full px-3 py-1 text-xs font-bold"
                                            [class]="
                                                item.isActive
                                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                    : 'bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-400'
                                            "
                                        >
                                            {{
                                                item.isActive
                                                    ? 'Activo'
                                                    : 'Inactivo'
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
                                                aria-label="Editar método de pago"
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
                                                aria-label="Eliminar método de pago"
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
                                        colspan="3"
                                        class="px-6 py-10 text-center text-sm text-gray-400"
                                    >
                                        {{
                                            loading()
                                                ? 'Cargando métodos de pago...'
                                                : 'No hay métodos de pago registrados.'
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
export default class PaymentMethodsPageComponent implements OnInit {
    private readonly _service = inject(PaymentMethodsService);
    private readonly _dialog = inject(MatDialog);
    protected readonly items = signal<PaymentMethod[]>([]);
    protected readonly loading = signal(false);
    protected readonly search = signal('');
    protected readonly filtered = computed(() => {
        const term = this.search().trim().toLowerCase();
        if (!term) {
            return this.items();
        }
        return this.items().filter((m) => m.name.toLowerCase().includes(term));
    });

    ngOnInit(): void {
        void this.load();
    }

    protected async load(): Promise<void> {
        this.loading.set(true);
        try {
            this.items.set(await firstValueFrom(this._service.getAll()));
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.loading.set(false);
        }
    }

    protected openDialog(method: PaymentMethod | null): void {
        const ref = this._dialog.open(PaymentMethodDialogComponent, {
            width: '460px',
            maxWidth: '95vw',
            data: method,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess(
                    method
                        ? 'Método de pago actualizado.'
                        : 'Método de pago creado.',
                );
                void this.load();
            }
        });
    }

    protected async toggleStatus(item: PaymentMethod): Promise<void> {
        try {
            await firstValueFrom(
                this._service.changeStatus(item.id, !item.isActive),
            );
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected async remove(item: PaymentMethod): Promise<void> {
        const ok = await SwalAlertService.confirm(
            'Eliminar método de pago',
            `¿Deseas eliminar "${item.name}"?`,
            'Sí, eliminar',
        );
        if (!ok) {
            return;
        }
        try {
            await firstValueFrom(this._service.remove(item.id));
            void SwalAlertService.showSuccess('Método de pago eliminado.');
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }
}
