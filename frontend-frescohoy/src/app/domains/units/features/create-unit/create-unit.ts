import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import { UnitsService } from '@/app/core/services/units.service';
import { validateTrimmedName } from '@/app/core/utils/catalog-form.utils';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-create-unit',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './create-unit.html',
    styleUrl: './create-unit.css',
})
export class CreateUnitComponent {
    private readonly _dialogRef = inject(MatDialogRef<CreateUnitComponent>);
    private readonly _service = inject(UnitsService);
    protected readonly name = signal('');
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
            await firstValueFrom(this._service.create({ name: trimmed }));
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
