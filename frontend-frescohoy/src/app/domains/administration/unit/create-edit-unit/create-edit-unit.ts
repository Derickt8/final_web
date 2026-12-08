import type { Observable } from 'rxjs';
import type { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
    form,
    FormField,
    maxLength,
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
import type { Unit } from '@/app/core/administration/unit-service/unit.types';
import { UnitService } from '@/app/core/administration/unit-service/unit.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-create-edit-unit',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatButtonModule, MatIconModule, FormField],
    templateUrl: './create-edit-unit.html',
})
export class CreateEditUnitComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<CreateEditUnitComponent>,
        { optional: true },
    );
    private readonly _unitService = inject(UnitService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly existingUnitData = inject<Unit | null>(MAT_DIALOG_DATA, {
        optional: true,
    });

    protected readonly isEditModeUnit = Boolean(this.existingUnitData?.id);
    protected readonly isSubmittingUnit = signal(false);

    protected readonly unitFormModel = signal({
        code: this.existingUnitData?.code ?? '',
        name: this.existingUnitData?.name ?? '',
        symbol: this.existingUnitData?.symbol ?? '',
        isActive: this.existingUnitData?.isActive ?? true,
    });

    protected readonly unitForm = form(this.unitFormModel, (formField) => {
        required(formField.code, {
            message: 'Debe ingresar el código de la presentación',
        });
        maxLength(formField.code, 30, {
            message: 'Máximo 30 caracteres',
        });
        required(formField.name, {
            message: 'Debe ingresar el nombre de la presentación',
        });
        maxLength(formField.name, 100, {
            message: 'Máximo 100 caracteres',
        });
        required(formField.symbol, {
            message: 'Debe ingresar la abreviatura o símbolo',
        });
        maxLength(formField.symbol, 20, {
            message: 'Máximo 20 caracteres',
        });
    });

    protected handleUnitCodeInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.unitFormModel.update((current) => ({
            ...current,
            code: input.value.toUpperCase(),
        }));
    }

    protected handleUnitSymbolInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.unitFormModel.update((current) => ({
            ...current,
            symbol: input.value.toUpperCase(),
        }));
    }

    protected toggleUnitActive(): void {
        this.unitFormModel.update((current) => ({
            ...current,
            isActive: !current.isActive,
        }));
    }

    protected async saveUnit(event: Event): Promise<void> {
        event.preventDefault();
        if (this.isSubmittingUnit()) {
            return;
        }
        await submit(this.unitForm, async () => {
            const raw = this.unitFormModel();
            const payload = {
                code: raw.code.trim().toUpperCase(),
                name: raw.name.trim(),
                symbol: raw.symbol.trim().toUpperCase(),
                allowsDecimals: false,
                isActive: raw.isActive,
            };

            this.isSubmittingUnit.set(true);
            this._spinner.show();
            try {
                const savedUnit = await firstValueFrom(
                    (this.isEditModeUnit && this.existingUnitData?.id
                        ? this.updateUnit$(this.existingUnitData.id, payload)
                        : this.createUnit$(payload)
                    ).pipe(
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
                    this.isEditModeUnit
                        ? `Presentación "${savedUnit.name}" actualizada correctamente.`
                        : `Presentación "${savedUnit.name}" creada correctamente.`,
                );
                this._dialogRef?.close(savedUnit);
            } finally {
                this.isSubmittingUnit.set(false);
            }
        });
    }

    protected closeUnitModal(): void {
        this._dialogRef?.close();
    }

    private createUnit$(
        payload: Omit<Unit, 'id' | 'createdAt' | 'updatedAt'>,
    ): Observable<Unit> {
        return this._unitService.create(payload);
    }

    private updateUnit$(id: string, payload: Partial<Unit>): Observable<Unit> {
        return this._unitService.update(id, payload);
    }
}
