import type { Observable } from 'rxjs';
import type { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
    selector: 'app-change-status-unit',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatButtonModule, MatIconModule],
    templateUrl: './change-status-unit.html',
})
export class ChangeStatusUnitComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusUnitComponent>,
        { optional: true },
    );
    private readonly _unitService = inject(UnitService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly unitData = inject<Unit>(MAT_DIALOG_DATA);

    protected readonly isSubmittingUnitStatus = signal(false);
    protected readonly isCurrentlyActive = this.unitData.isActive;
    protected readonly targetIsActive = !this.isCurrentlyActive;

    protected async confirmStatusChangeUnit(): Promise<void> {
        if (!this.unitData.id || this.isSubmittingUnitStatus()) {
            return;
        }
        this.isSubmittingUnitStatus.set(true);
        this._spinner.show();
        try {
            const updatedUnit = await firstValueFrom(
                this.changeStatus$(this.unitData.id, this.targetIsActive).pipe(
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
                `La presentación "${updatedUnit.name}" fue ${updatedUnit.isActive ? 'activada' : 'desactivada'} correctamente.`,
            );
            this._dialogRef?.close(updatedUnit);
        } finally {
            this.isSubmittingUnitStatus.set(false);
        }
    }

    protected closeStatusUnitModal(): void {
        this._dialogRef?.close();
    }

    private changeStatus$(id: string, isActive: boolean): Observable<Unit> {
        return this._unitService.changeStatus(id, isActive);
    }
}
