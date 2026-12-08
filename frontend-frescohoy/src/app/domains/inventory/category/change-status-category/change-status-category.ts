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
import type { Category } from '@/app/core/inventory/category-service/category.types';
import { CategoryService } from '@/app/core/inventory/category-service/category.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-change-status-category',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatButtonModule, MatIconModule],
    templateUrl: './change-status-category.html',
})
export class ChangeStatusCategoryComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusCategoryComponent>,
        { optional: true },
    );
    private readonly _categoryService = inject(CategoryService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly categoryData = inject<Category>(MAT_DIALOG_DATA);

    protected readonly isSubmittingCategoryStatus = signal(false);
    protected readonly isCurrentlyActive = this.categoryData.isActive;
    protected readonly targetIsActive = !this.isCurrentlyActive;

    protected async confirmStatusChangeCategory(): Promise<void> {
        if (!this.categoryData.id || this.isSubmittingCategoryStatus()) {
            return;
        }
        this.isSubmittingCategoryStatus.set(true);
        this._spinner.show();
        try {
            const updatedCategory = await firstValueFrom(
                this.changeStatus$(
                    this.categoryData.id,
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
                `La categoría "${updatedCategory.name}" fue ${updatedCategory.isActive ? 'activada' : 'desactivada'} correctamente.`,
            );
            this._dialogRef?.close(updatedCategory);
        } finally {
            this.isSubmittingCategoryStatus.set(false);
        }
    }

    protected closeStatusCategoryModal(): void {
        this._dialogRef?.close();
    }

    private changeStatus$(id: string, isActive: boolean): Observable<Category> {
        return this._categoryService.changeStatus(id, isActive);
    }
}
