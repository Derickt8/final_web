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
import type { ProductUnit } from '@/app/core/inventory/product-unit-service/product-unit.types';
import { ProductUnitService } from '@/app/core/inventory/product-unit-service/product-unit.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-change-status-product-unit',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatButtonModule, MatIconModule],
    templateUrl: './change-status-product-unit.html',
})
export class ChangeStatusProductUnitComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusProductUnitComponent>,
        { optional: true },
    );
    private readonly _productUnitService = inject(ProductUnitService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly productUnitData =
        inject<ProductUnit>(MAT_DIALOG_DATA);

    protected readonly isSubmittingProductUnitStatus = signal(false);
    protected readonly isCurrentlyActive = this.productUnitData.isActive;
    protected readonly targetIsActive = !this.isCurrentlyActive;

    protected async confirmStatusChangeProductUnit(): Promise<void> {
        if (!this.productUnitData.id || this.isSubmittingProductUnitStatus()) {
            return;
        }
        this.isSubmittingProductUnitStatus.set(true);
        this._spinner.show();
        try {
            const updatedProductUnit = await firstValueFrom(
                this.changeStatus$(
                    this.productUnitData.id,
                    this.targetIsActive,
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
                `La presentación "${updatedProductUnit.name}" fue ${updatedProductUnit.isActive ? 'activada' : 'desactivada'} correctamente.`,
            );
            this._dialogRef?.close(updatedProductUnit);
        } finally {
            this.isSubmittingProductUnitStatus.set(false);
        }
    }

    protected closeStatusProductUnitModal(): void {
        this._dialogRef?.close();
    }

    private changeStatus$(
        id: string,
        isActive: boolean,
    ): Observable<ProductUnit> {
        return this._productUnitService.changeStatus(id, isActive);
    }
}
