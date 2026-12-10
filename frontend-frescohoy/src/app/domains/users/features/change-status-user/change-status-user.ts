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
import type { User } from '@/app/core/users/user.types';
import { UsersService } from '@/app/core/services/users.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-change-status-user',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
    templateUrl: './change-status-user.html',
    styleUrl: './change-status-user.css',
})
export class ChangeStatusUserComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusUserComponent, boolean>,
        { optional: true },
    );
    private readonly _usersService = inject(UsersService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly userData = inject<User>(MAT_DIALOG_DATA);

    protected readonly isSubmittingUserStatus = signal(false);
    protected readonly isCurrentlyActiveUser = this.userData.isActive;
    protected readonly targetActiveUser = !this.isCurrentlyActiveUser;

    protected async confirmStatusChangeUser(): Promise<void> {
        this.isSubmittingUserStatus.set(true);
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.changeStatusUser$(
                    this.userData.id,
                    this.targetActiveUser,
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
            this.isSubmittingUserStatus.set(false);
        }
    }

    protected closeUserStatusModal(updated: boolean): void {
        this._dialogRef?.close(updated);
    }

    private changeStatusUser$(id: string, isActive: boolean): Observable<User> {
        return this._usersService.changeStatus(id, isActive);
    }
}
