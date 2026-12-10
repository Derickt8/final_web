import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type { User } from '@/app/core/services/users.service';
import { UsersService } from '@/app/core/services/users.service';
import { CreateUserComponent } from '@/app/domains/users/features/create-user/create-user';
import { EditUserComponent } from '@/app/domains/users/features/edit-user/edit-user';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-users',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './list-users.html',
    styleUrl: './list-users.css',
})
export default class ListUsersComponent implements OnInit {
    private readonly _service = inject(UsersService);
    private readonly _dialog = inject(MatDialog);
    protected readonly items = signal<User[]>([]);
    protected readonly loading = signal(false);
    protected readonly search = signal('');
    protected readonly filtered = computed(() => {
        const term = this.search().trim().toLowerCase();
        if (!term) {
            return this.items();
        }
        return this.items().filter(
            (u) =>
                u.fullName.toLowerCase().includes(term) ||
                u.email.toLowerCase().includes(term) ||
                u.role.toLowerCase().includes(term),
        );
    });

    ngOnInit(): void {
        void this.load();
    }

    protected async load(): Promise<void> {
        this.loading.set(true);
        try {
            this.items.set(await firstValueFrom(this._service.getAll()));
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.loading.set(false);
        }
    }

    protected openCreate(): void {
        const ref = this._dialog.open(CreateUserComponent, {
            width: '500px',
            maxWidth: '95vw',
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Usuario creado.');
                void this.load();
            }
        });
    }

    protected openEdit(user: User): void {
        const ref = this._dialog.open(EditUserComponent, {
            width: '500px',
            maxWidth: '95vw',
            data: user,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Usuario actualizado.');
                void this.load();
            }
        });
    }

    protected async toggleStatus(item: User): Promise<void> {
        try {
            await firstValueFrom(
                this._service.changeStatus(item.id, !item.isActive),
            );
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected async remove(item: User): Promise<void> {
        const ok = await SwalAlertService.confirm(
            'Eliminar usuario',
            `¿Deseas eliminar a "${item.fullName}"?`,
            'Sí, eliminar',
        );
        if (!ok) {
            return;
        }
        try {
            await firstValueFrom(this._service.remove(item.id));
            void SwalAlertService.showSuccess('Usuario eliminado.');
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }
}
