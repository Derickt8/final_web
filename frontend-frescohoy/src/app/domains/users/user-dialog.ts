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
import type { User, UserPayload } from '@/app/core/services/users.service';
import { UsersService } from '@/app/core/services/users.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-user-dialog',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    template: `
        <div
            class="flex w-full flex-col gap-5 rounded-3xl bg-white p-6 dark:bg-zinc-900"
        >
            <div
                class="flex items-center justify-between border-b border-gray-200 pb-4 dark:border-zinc-800"
            >
                <div>
                    <div
                        class="text-xs font-extrabold tracking-widest text-emerald-600 uppercase dark:text-emerald-400"
                    >
                        Administración
                    </div>
                    <h2
                        class="text-xl font-extrabold text-gray-900 dark:text-gray-100"
                    >
                        {{ existing ? 'Editar Usuario' : 'Nuevo Usuario' }}
                    </h2>
                </div>
                <button
                    type="button"
                    mat-icon-button
                    (click)="close(false)"
                    aria-label="Cerrar modal"
                >
                    <mat-icon svgIcon="x" class="h-5 w-5 text-gray-500" />
                </button>
            </div>

            <form (submit)="save($event)" class="flex flex-col gap-4">
                <div class="flex flex-col gap-1.5">
                    <label
                        for="userFullNameInput"
                        class="px-1 text-xs font-bold text-gray-500 uppercase"
                    >
                        Nombre completo *
                    </label>
                    <input
                        id="userFullNameInput"
                        name="fullName"
                        type="text"
                        required
                        maxlength="120"
                        [ngModel]="fullName()"
                        (ngModelChange)="fullName.set($event)"
                        placeholder="Ej. María Gómez"
                        class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                    />
                </div>

                <div class="flex flex-col gap-1.5">
                    <label
                        for="userEmailInput"
                        class="px-1 text-xs font-bold text-gray-500 uppercase"
                    >
                        Correo electrónico *
                    </label>
                    <input
                        id="userEmailInput"
                        name="email"
                        type="email"
                        required
                        [ngModel]="email()"
                        (ngModelChange)="email.set($event)"
                        placeholder="usuario&#64;frescohoy.com"
                        class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                    />
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div class="flex flex-col gap-1.5">
                        <label
                            for="userRoleSelect"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Rol *
                        </label>
                        <select
                            id="userRoleSelect"
                            name="role"
                            required
                            [ngModel]="role()"
                            (ngModelChange)="role.set($event)"
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        >
                            <option value="ADMIN">ADMIN</option>
                            <option value="CUSTOMER">CUSTOMER</option>
                        </select>
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="userPasswordInput"
                            class="px-1 text-xs font-bold text-gray-500 uppercase"
                        >
                            Contraseña {{ existing ? '(opcional)' : '*' }}
                        </label>
                        <input
                            id="userPasswordInput"
                            name="password"
                            type="password"
                            [required]="!existing"
                            [ngModel]="password()"
                            (ngModelChange)="password.set($event)"
                            [placeholder]="
                                existing
                                    ? 'Dejar vacío para mantener'
                                    : 'Mínimo 6 caracteres'
                            "
                            class="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                        />
                    </div>
                </div>

                <div
                    class="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-zinc-800"
                >
                    <button
                        type="button"
                        (click)="close(false)"
                        class="cursor-pointer rounded-2xl bg-gray-100 px-5 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-200 dark:bg-zinc-800 dark:text-gray-200"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        [disabled]="saving()"
                        class="flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                    >
                        <mat-icon svgIcon="check" class="h-4 w-4" />
                        <span>{{ saving() ? 'Guardando...' : 'Guardar' }}</span>
                    </button>
                </div>
            </form>
        </div>
    `,
})
export class UserDialogComponent {
    private readonly _dialogRef = inject(MatDialogRef<UserDialogComponent>);
    private readonly _service = inject(UsersService);
    protected readonly existing = inject<User | null>(MAT_DIALOG_DATA, {
        optional: true,
    });
    protected readonly fullName = signal(this.existing?.fullName ?? '');
    protected readonly email = signal(this.existing?.email ?? '');
    protected readonly role = signal<UserRole>(
        this.existing?.role ?? 'CUSTOMER',
    );
    protected readonly password = signal('');
    protected readonly saving = signal(false);

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        const trimmedName = this.fullName().trim();
        const trimmedEmail = this.email().trim();
        const trimmedPassword = this.password().trim();

        if (!trimmedName || !trimmedEmail) {
            void SwalAlertService.showWarning(
                'El nombre completo y el correo son requeridos.',
            );
            return;
        }
        if (!this.existing && !trimmedPassword) {
            void SwalAlertService.showWarning(
                'La contraseña es requerida al crear un usuario.',
            );
            return;
        }
        if (trimmedPassword && trimmedPassword.length < 6) {
            void SwalAlertService.showWarning(
                'La contraseña debe tener al menos 6 caracteres.',
            );
            return;
        }

        const payload: UserPayload = {
            fullName: trimmedName,
            email: trimmedEmail,
            role: this.role(),
            ...(trimmedPassword ? { password: trimmedPassword } : {}),
        };

        this.saving.set(true);
        try {
            if (this.existing) {
                await firstValueFrom(
                    this._service.update(this.existing.id, payload),
                );
            } else {
                await firstValueFrom(this._service.create(payload));
            }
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
