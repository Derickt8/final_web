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
    email,
    form,
    maxLength,
    required,
    submit,
    validate,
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
import type { UserRole } from '@/app/core/auth/auth.types';
import type { User } from '@/app/core/users/user.types';
import type { CustomSelectOption } from '@/app/core/utils/index.type';
import { UsersService } from '@/app/core/services/users.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-user',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        FormField,
        CustomSelectComponent,
    ],
    templateUrl: './edit-user.html',
    styleUrl: './edit-user.css',
})
export class EditUserComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<EditUserComponent, boolean>,
        { optional: true },
    );
    private readonly _usersService = inject(UsersService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly existingUser = inject<User>(MAT_DIALOG_DATA);

    protected readonly isSubmittingUser = signal(false);
    protected readonly roleOptionsUser: CustomSelectOption[] = [
        { label: 'ADMIN', value: 'ADMIN' },
        { label: 'CUSTOMER', value: 'CUSTOMER' },
    ];

    protected readonly editUserModel = signal({
        fullName: this.existingUser.fullName,
        email: this.existingUser.email,
        role: this.existingUser.role as UserRole,
        password: '',
    });

    protected readonly editUserForm = form(this.editUserModel, (field) => {
        required(field.fullName, {
            message: 'El nombre completo es obligatorio',
        });
        maxLength(field.fullName, 150, { message: 'Máximo 150 caracteres' });
        required(field.email, { message: 'El correo es obligatorio' });
        email(field.email, { message: 'Debe ingresar un correo válido' });
        maxLength(field.email, 150, { message: 'Máximo 150 caracteres' });
        required(field.role, { message: 'Selecciona un rol' });
        validate(field.password, ({ value }) => {
            const trimmed = value().trim();
            if (trimmed.length > 0 && trimmed.length < 6) {
                return {
                    kind: 'minLength',
                    message: 'La contraseña debe tener al menos 6 caracteres',
                };
            }
            return null;
        });
    });

    protected saveUser(event: Event): void {
        event.preventDefault();
        void submit(this.editUserForm, {
            action: async () => {
                const model = this.editUserModel();
                const trimmedPassword = model.password.trim();
                const payload: Partial<User> = {
                    fullName: model.fullName.trim(),
                    email: model.email.trim(),
                    role: model.role,
                    ...(trimmedPassword ? { password: trimmedPassword } : {}),
                };

                this.isSubmittingUser.set(true);
                void this._ngxSpinnerService.show();
                try {
                    await firstValueFrom(
                        this.updateUser$(this.existingUser.id, payload).pipe(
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
                    this.isSubmittingUser.set(false);
                }
            },
            onInvalid: () => {
                this.editUserForm.fullName().markAsTouched();
                this.editUserForm.email().markAsTouched();
                this.editUserForm.role().markAsTouched();
                this.editUserForm.password().markAsTouched();
            },
        });
    }

    protected closeUserModal(saved: boolean): void {
        this._dialogRef?.close(saved);
    }

    private updateUser$(id: string, payload: Partial<User>): Observable<User> {
        return this._usersService.update(id, payload);
    }
}
