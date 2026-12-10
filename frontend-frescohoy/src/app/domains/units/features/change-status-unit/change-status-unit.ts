import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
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
    selector: 'app-change-status-unit',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
    templateUrl: './change-status-unit.html',
    styleUrl: './change-status-unit.css',
})
export class ChangeStatusUnitComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusUnitComponent, boolean>,
        { optional: true },
    );
    private readonly _unitsService = inject(UnitsService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly unitData = inject<Unit>(MAT_DIALOG_DATA);

    protected readonly isSubmittingUnitStatus = signal(false);
    protected readonly isCurrentlyActiveUnit = this.unitData.isActive;
    protected readonly targetActiveUnit = !this.isCurrentlyActiveUnit;

    protected async confirmStatusChangeUnit(): Promise<void> {
        this.isSubmittingUnitStatus.set(true);
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.changeStatusUnit$(
                    this.unitData.id,
                    this.targetActiveUnit,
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
            this.isSubmittingUnitStatus.set(false);
        }
    }

    protected closeUnitStatusModal(updated: boolean): void {
        this._dialogRef?.close(updated);
    }

    private changeStatusUnit$(id: string, isActive: boolean): Observable<Unit> {
        return this._unitsService.changeStatus(id, isActive);
    }
}
