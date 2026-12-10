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
import { CreatePaymentMethodComponent } from '@/app/domains/payment-methods/features/create-payment-method/create-payment-method';
import { EditPaymentMethodComponent } from '@/app/domains/payment-methods/features/edit-payment-method/edit-payment-method';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-payment-methods',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './list-payment-methods.html',
    styleUrl: './list-payment-methods.css',
})
export default class ListPaymentMethodsComponent implements OnInit {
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

    protected openCreate(): void {
        const ref = this._dialog.open(CreatePaymentMethodComponent, {
            width: '460px',
            maxWidth: '95vw',
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Método de pago creado.');
                void this.load();
            }
        });
    }

    protected openEdit(method: PaymentMethod): void {
        const ref = this._dialog.open(EditPaymentMethodComponent, {
            width: '460px',
            maxWidth: '95vw',
            data: method,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess(
                    'Método de pago actualizado.',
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
