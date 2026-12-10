import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    firstValueFrom,
    of,
    timeout,
} from 'rxjs';
import type { User, UserResponse, UserRow } from '@/app/core/users/user.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    StatCard,
} from '@/app/core/utils/index.type';
import { UsersService } from '@/app/core/services/users.service';
import { StatusEnum } from '@/app/core/utils/status.type';
import {
    STANDARD_DIALOG_CONFIG,
    TABLE_ACTION_CLASSES,
    buildStatusCellRender,
    formatLocaleDate,
} from '@/app/core/utils/table-render.utils';
import { ChangeStatusUserComponent } from '@/app/domains/users/features/change-status-user/change-status-user';
import { CreateUserComponent } from '@/app/domains/users/features/create-user/create-user';
import { EditUserComponent } from '@/app/domains/users/features/edit-user/edit-user';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-users',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        MatDialogModule,
        SearchCustomComponent,
        CustomSelectComponent,
        ButtonCreateCustomComponent,
        CardCustomComponent,
        TableCustomComponent,
        PaginatorComponent,
    ],
    templateUrl: './list-users.html',
    styleUrl: './list-users.css',
})
export default class ListUsersComponent implements OnInit {
    private readonly _usersService = inject(UsersService);
    private readonly _matDialog = inject(MatDialog);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);

    readonly createButtonConfig: ButtonCustomType = {
        title: 'Nuevo Usuario',
        icon: 'plus',
        class: 'flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700',
    };

    protected readonly isLoadingUser = signal(false);
    protected readonly pageIndexUser = signal(1);
    protected readonly pageSizeUser = signal(10);
    protected readonly totalRecordsUser = signal(0);
    protected readonly activeCountUser = signal(0);
    protected readonly adminCountUser = signal(0);

    protected readonly searchUserControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterUserForm = new FormGroup({
        status: new FormControl<string>('', { nonNullable: true }),
    });

    protected readonly statusUserOptions: CustomSelectOption[] = [
        { label: 'Activos', value: StatusEnum.ACTIVE },
        { label: 'Inactivos', value: StatusEnum.INACTIVE },
    ];

    protected readonly statCardsUser = computed<StatCard[]>(() => [
        {
            title: 'Total Usuarios',
            value: String(this.totalRecordsUser()),
            subtext: 'Registros filtrados',
            svgIcon: 'users',
            iconClass: 'text-emerald-600 dark:text-emerald-400',
            iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
        },
        {
            title: 'Activos en Página',
            value: String(this.activeCountUser()),
            subtext: 'Con acceso habilitado',
            svgIcon: 'circle-check',
            iconClass: 'text-sky-600 dark:text-sky-400',
            iconBgClass: 'bg-sky-50 dark:bg-sky-950/50',
        },
        {
            title: 'Administradores',
            value: String(this.adminCountUser()),
            subtext: 'Rol ADMIN en página',
            svgIcon: 'shield-check',
            iconClass: 'text-indigo-600 dark:text-indigo-400',
            iconBgClass: 'bg-indigo-50 dark:bg-indigo-950/50',
        },
    ]);

    protected readonly columnDefsUser: ColumnDef<UserRow>[] = [
        {
            field: 'recordNumber',
            header: '#',
            headerClass: 'px-6 py-4 w-16',
            cellClass: 'px-6 py-4 font-semibold text-gray-500 dark:text-gray-400',
        },
        {
            field: 'fullName',
            header: 'Nombre',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 font-semibold text-gray-900 dark:text-gray-100',
        },
        {
            field: 'email',
            header: 'Correo',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 text-gray-600 dark:text-gray-300',
        },
        {
            field: 'role',
            header: 'Rol',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4',
            cellRenderer: (row) => ({
                text: row.role,
                class:
                    row.role === 'ADMIN'
                        ? 'inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'inline-flex rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
            }),
        },
        {
            field: 'isActive',
            header: 'Estado',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4',
            cellRenderer: (row) => buildStatusCellRender(row.isActive),
        },
        {
            field: 'createdAt',
            header: 'Registro',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 text-gray-600 dark:text-gray-300',
            cellRenderer: (row) => ({
                text: formatLocaleDate(row.createdAt),
            }),
        },
    ];

    protected readonly dataSourceUser = new MatTableDataSource<UserRow>([]);

    ngOnInit(): void {
        this.setupSearchSubscriptionsUser();
        this.loadInitialDataUser();
    }

    protected loadInitialDataUser(): void {
        this.loadUsers();
    }

    protected loadUsers(): void {
        const searchTerm = this.searchUserControl.value.trim();
        const statusFilter = this.filterUserForm.controls.status.value;
        const whereFilter: { isActive?: boolean } =
            statusFilter === StatusEnum.ACTIVE
                ? { isActive: true }
                : statusFilter === StatusEnum.INACTIVE
                  ? { isActive: false }
                  : {};

        this.isLoadingUser.set(true);
        void this._ngxSpinnerService.show();

        this.loadUsers$(
            this.pageIndexUser(),
            this.pageSizeUser(),
            whereFilter,
            searchTerm,
        )
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return of<UserResponse>({
                        data: [],
                        total: 0,
                        page: this.pageIndexUser(),
                        limit: this.pageSizeUser(),
                    });
                }),
                finalize(() => {
                    this.isLoadingUser.set(false);
                    void this._ngxSpinnerService.hide();
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                const offset =
                    (this.pageIndexUser() - 1) * this.pageSizeUser();
                const rows: UserRow[] = response.data.map((user, index) => ({
                    ...user,
                    recordNumber: offset + index + 1,
                    actions: [
                        {
                            label: 'Editar',
                            svgIcon: 'pencil',
                            class: TABLE_ACTION_CLASSES.edit,
                            action: () => this.openEditUserModal(user),
                        },
                        {
                            label: user.isActive ? 'Desactivar' : 'Activar',
                            svgIcon: 'power',
                            class: TABLE_ACTION_CLASSES.status,
                            action: () =>
                                this.openChangeStatusUserModal(user),
                        },
                        {
                            label: 'Eliminar',
                            svgIcon: 'trash-2',
                            class: TABLE_ACTION_CLASSES.delete,
                            action: () => void this.removeUser(user),
                        },
                    ],
                }));

                this.dataSourceUser.data = rows;
                this.totalRecordsUser.set(response.total);
                this.activeCountUser.set(
                    rows.filter((item) => item.isActive).length,
                );
                this.adminCountUser.set(
                    rows.filter((item) => item.role === 'ADMIN').length,
                );
            });
    }

    protected openCreateUserModal(): void {
        const dialogRef = this._matDialog.open(CreateUserComponent, {
            ...STANDARD_DIALOG_CONFIG,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Usuario creado.');
                    this.pageIndexUser.set(1);
                    this.loadUsers();
                }
            });
    }

    protected openEditUserModal(user: User): void {
        const dialogRef = this._matDialog.open(EditUserComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: user,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Usuario actualizado.');
                    this.loadUsers();
                }
            });
    }

    protected openChangeStatusUserModal(user: User): void {
        const dialogRef = this._matDialog.open(ChangeStatusUserComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: user,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updated) => {
                if (updated) {
                    void SwalAlertService.showSuccess(
                        'Estado del usuario actualizado.',
                    );
                    this.loadUsers();
                }
            });
    }

    protected async removeUser(user: User): Promise<void> {
        const confirmed = await SwalAlertService.confirm(
            'Eliminar usuario',
            `¿Deseas eliminar a "${user.fullName}"?`,
            'Sí, eliminar',
        );
        if (!confirmed) {
            return;
        }
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.removeUser$(user.id).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            void SwalAlertService.showSuccess('Usuario eliminado.');
            this.pageIndexUser.set(1);
            this.loadUsers();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected onPageChangeUser(nextPage: number): void {
        this.pageIndexUser.set(nextPage);
        this.loadUsers();
    }

    protected onPageSizeChangeUser(nextSize: number): void {
        this.pageSizeUser.set(nextSize);
        this.pageIndexUser.set(1);
        this.loadUsers();
    }

    private setupSearchSubscriptionsUser(): void {
        this.searchUserControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexUser.set(1);
                this.loadUsers();
            });

        this.filterUserForm.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexUser.set(1);
                this.loadUsers();
            });
    }

    private loadUsers$(
        page: number,
        limit: number,
        where: { isActive?: boolean },
        search: string,
    ): Observable<UserResponse> {
        return this._usersService.findAll(page, limit, where, search);
    }

    private removeUser$(id: string): Observable<void> {
        return this._usersService.remove(id);
    }
}
