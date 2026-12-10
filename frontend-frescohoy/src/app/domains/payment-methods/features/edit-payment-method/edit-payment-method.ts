import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import {
    FormField,
    form,
    maxLength,
    required,
    submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogModule,
    MatDialogRef,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgxSpinnerService } from 'ngx-spinner';
import { finalize, firstValueFrom, timeout } from 'rxjs';
import type { PaymentMethod } from '@/app/core/payment-methods/payment-method.types';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-payment-method',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        FormField,
    ],
    templateUrl: './edit-payment-method.html',
    styleUrl: './edit-payment-method.css',
})
export class EditPaymentMethodComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<EditPaymentMethodComponent, boolean>,
        { optional: true },
    );
    private readonly _paymentMethodsService = inject(PaymentMethodsService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly existingPaymentMethod =
        inject<PaymentMethod>(MAT_DIALOG_DATA);

    protected readonly isSubmittingPaymentMethod = signal(false);
    protected readonly editPaymentMethodModel = signal({
        name: this.existingPaymentMethod.name,
    });

    protected readonly editPaymentMethodForm = form(
        this.editPaymentMethodModel,
        (field) => {
            required(field.name, { message: 'El nombre es obligatorio' });
            maxLength(field.name, 100, { message: 'Máximo 100 caracteres' });
        },
    );

    protected savePaymentMethod(event: Event): void {
        event.preventDefault();
        void submit(this.editPaymentMethodForm, {
            action: async () => {
                const trimmedName =
                    this.editPaymentMethodModel().name.trim();
                if (!trimmedName) {
                    void SwalAlertService.showWarning(
                        'El nombre es obligatorio.',
                    );
                    return;
                }
                this.isSubmittingPaymentMethod.set(true);
                void this._ngxSpinnerService.show();
                try {
                    await firstValueFrom(
                        this.updatePaymentMethod$(
                            this.existingPaymentMethod.id,
                            { name: trimmedName },
                        ).pipe(
                            timeout(15000),
                            finalize(() => void this._ngxSpinnerService.hide()),
                        ),
                    );
                    this._dialogRef?.close(true);
                } catch (error) {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error as HttpErrorResponse),
                    );
                } finally {
                    this.isSubmittingPaymentMethod.set(false);
                }
            },
            onInvalid: () => {
                this.editPaymentMethodForm.name().markAsTouched();
            },
        });
    }

    protected closePaymentMethodModal(saved: boolean): void {
        this._dialogRef?.close(saved);
    }

    private updatePaymentMethod$(
        id: string,
        payload: Partial<PaymentMethod>,
    ): Observable<PaymentMethod> {
        return this._paymentMethodsService.update(id, payload);
    }
}
