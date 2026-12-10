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
import type { Unit } from '@/app/core/units/unit.types';
import { UnitsService } from '@/app/core/services/units.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-unit',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        FormField,
    ],
    templateUrl: './edit-unit.html',
    styleUrl: './edit-unit.css',
})
export class EditUnitComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<EditUnitComponent, boolean>,
        { optional: true },
    );
    private readonly _unitsService = inject(UnitsService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly existingUnit = inject<Unit>(MAT_DIALOG_DATA);

    protected readonly isSubmittingUnit = signal(false);
    protected readonly editUnitModel = signal({
        name: this.existingUnit.name,
    });

    protected readonly editUnitForm = form(this.editUnitModel, (field) => {
        required(field.name, { message: 'El nombre es obligatorio' });
        maxLength(field.name, 100, { message: 'Máximo 100 caracteres' });
    });

    protected saveUnit(event: Event): void {
        event.preventDefault();
        void submit(this.editUnitForm, {
            action: async () => {
                const trimmedName = this.editUnitModel().name.trim();
                if (!trimmedName) {
                    void SwalAlertService.showWarning(
                        'El nombre es obligatorio.',
                    );
                    return;
                }
                this.isSubmittingUnit.set(true);
                void this._ngxSpinnerService.show();
                try {
                    await firstValueFrom(
                        this.updateUnit$(this.existingUnit.id, {
                            name: trimmedName,
                        }).pipe(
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
                    this.isSubmittingUnit.set(false);
                }
            },
            onInvalid: () => {
                this.editUnitForm.name().markAsTouched();
            },
        });
    }

    protected closeUnitModal(saved: boolean): void {
        this._dialogRef?.close(saved);
    }

    private updateUnit$(id: string, payload: Partial<Unit>): Observable<Unit> {
        return this._unitsService.update(id, payload);
    }
}
