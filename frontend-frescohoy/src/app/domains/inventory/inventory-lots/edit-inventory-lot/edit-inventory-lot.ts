import type { Observable } from 'rxjs';
import type { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
    form,
    FormField,
    maxLength,
    min,
    required,
    submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    catchError,
    finalize,
    firstValueFrom,
    throwError,
    timeout,
} from 'rxjs';
import type { InventoryLot } from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import { InventoryLotService } from '@/app/core/inventory/inventory-lot-service/inventory-lot.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-inventory-lot',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatButtonModule, MatIconModule, FormField],
    templateUrl: './edit-inventory-lot.html',
})
export class EditInventoryLotComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<EditInventoryLotComponent>,
        { optional: true },
    );
    private readonly _inventoryLotService = inject(InventoryLotService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly lotData = inject<InventoryLot>(MAT_DIALOG_DATA);

    protected readonly isSubmittingLotEdit = signal(false);
    protected readonly dateErrorLotEdit = signal<string | null>(null);
    protected readonly isPerishableLotEdit =
        this.lotData.product?.isPerishable ?? Boolean(this.lotData.expirationDate);

    protected readonly editLotModel = signal({
        supplierName: this.lotData.supplierName,
        unitCost: Number(this.lotData.unitCost),
        basePrice: Number(this.lotData.basePrice),
        expirationDate: this.lotData.expirationDate
            ? this.lotData.expirationDate.slice(0, 10)
            : '',
    });

    protected readonly editLotForm = form(this.editLotModel, (formField) => {
        required(formField.supplierName, {
            message: 'Debe ingresar el nombre del proveedor',
        });
        maxLength(formField.supplierName, 150, {
            message: 'Máximo 150 caracteres',
        });
        min(formField.unitCost, 0, {
            message: 'El costo no puede ser negativo',
        });
        min(formField.basePrice, 0.01, {
            message: 'El precio base debe ser mayor a 0',
        });
    });

    protected saveEditLot(event: Event): void {
        event.preventDefault();
        if (!this.lotData.id || this.isSubmittingLotEdit()) {
            return;
        }
        this.dateErrorLotEdit.set(null);
        const model = this.editLotModel();
        if (this.isPerishableLotEdit) {
            if (!model.expirationDate) {
                this.dateErrorLotEdit.set(
                    'Los lotes perecederos requieren fecha de caducidad.',
                );
                return;
            }
            if (model.expirationDate <= this.lotData.entryDate.slice(0, 10)) {
                this.dateErrorLotEdit.set(
                    'La fecha de caducidad debe ser posterior a la fecha de ingreso.',
                );
                return;
            }
        }

        void submit(this.editLotForm, async () => {
            this.isSubmittingLotEdit.set(true);
            this._spinner.show();
            try {
                const payload = this.editLotModel();
                const updatedLot = await firstValueFrom(
                    this.updateLot$(this.lotData.id as string, {
                        supplierName: payload.supplierName.trim(),
                        unitCost: Number(payload.unitCost),
                        basePrice: Number(payload.basePrice),
                        expirationDate: this.isPerishableLotEdit
                            ? payload.expirationDate
                            : null,
                    }).pipe(
                        timeout(15000),
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return throwError(() => error);
                        }),
                        finalize(() => {
                            this._spinner.hide();
                        }),
                    ),
                );
                await SwalAlertService.showSuccess(
                    `Lote ${updatedLot.lotCode} actualizado correctamente.`,
                );
                this._dialogRef?.close(updatedLot);
            } finally {
                this.isSubmittingLotEdit.set(false);
            }
        });
    }

    protected closeEditLotModal(): void {
        this._dialogRef?.close();
    }

    private updateLot$(
        id: string,
        payload: Partial<InventoryLot>,
    ): Observable<InventoryLot> {
        return this._inventoryLotService.update(id, payload);
    }
}
