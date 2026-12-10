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
import type { UserRole } from '@/app/core/auth/auth.types';
import type { User } from '@/app/core/services/users.service';
import { UsersService } from '@/app/core/services/users.service';
import { validateAndBuildUserPayload } from '@/app/domains/users/utils/user-form.helper';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-user',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './edit-user.html',
    styleUrl: './edit-user.css',
})
export class EditUserComponent {
    private readonly _dialogRef = inject(MatDialogRef<EditUserComponent>);
    private readonly _service = inject(UsersService);
    protected readonly existing = inject<User>(MAT_DIALOG_DATA);
    protected readonly fullName = signal(this.existing.fullName);
    protected readonly email = signal(this.existing.email);
    protected readonly role = signal<UserRole>(this.existing.role);
    protected readonly password = signal('');
    protected readonly saving = signal(false);

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        const result = validateAndBuildUserPayload({
            fullName: this.fullName(),
            email: this.email(),
            role: this.role(),
            password: this.password(),
            isEdit: true,
        });
        if (!result.ok) {
            void SwalAlertService.showWarning(result.error);
            return;
        }

        this.saving.set(true);
        try {
            await firstValueFrom(
                this._service.update(this.existing.id, result.payload),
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
