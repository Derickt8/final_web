import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type { Unit } from '@/app/core/services/units.service';
import { UnitsService } from '@/app/core/services/units.service';
import { validateTrimmedName } from '@/app/core/utils/catalog-form.utils';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-unit',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './edit-unit.html',
    styleUrl: './edit-unit.css',
})
export class EditUnitComponent {
    private readonly _dialogRef = inject(MatDialogRef<EditUnitComponent>);
    private readonly _service = inject(UnitsService);
    protected readonly existing = inject<Unit>(MAT_DIALOG_DATA);
    protected readonly name = signal(this.existing.name);
    protected readonly saving = signal(false);

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        const trimmed = validateTrimmedName(this.name());
        if (!trimmed) {
            void SwalAlertService.showWarning('El nombre es requerido.');
            return;
        }
        this.saving.set(true);
        try {
            await firstValueFrom(
                this._service.update(this.existing.id, { name: trimmed }),
            );
            this._dialogRef.close(true);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.saving.set(false);
        }
    }
}
