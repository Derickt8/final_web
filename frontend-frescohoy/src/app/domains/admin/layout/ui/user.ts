import { Component, computed, inject } from '@angular/core';
import { MatPseudoCheckbox } from '@angular/material/core';
import { MatIcon } from '@angular/material/icon';
import { MatDivider } from '@angular/material/list';
import {
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
} from '@angular/material/menu';
import { Router } from '@angular/router';
import type { Scheme } from '@/app/core/theming';
import { AuthService } from '@/app/core/auth/auth.service';
import { SessionService } from '@/app/core/auth/session.service';
import { Theming } from '@/app/core/theming';

@Component({
    selector: 'user',
    standalone: true,
    imports: [
        MatDivider,
        MatIcon,
        MatMenu,
        MatMenuItem,
        MatPseudoCheckbox,
        MatMenuTrigger,
    ],
    template: `
        <button
                type="button"
                class="flex w-full cursor-pointer items-center gap-x-3 rounded-xl p-2 text-left transition-colors hover:bg-neutral-700/10 dark:hover:bg-neutral-300/10"
                [matMenuTriggerFor]="userMenu">
            <div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-sm font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                {{ initials() }}
            </div>
            <div class="flex min-w-0 flex-auto flex-col select-none">
                <div class="truncate font-medium">
                    {{ fullName() }}
                </div>
                <div class="text-on-surface-variant truncate text-sm">
                    {{ email() }}
                </div>
            </div>
            <mat-icon
                    class="size-4 shrink-0"
                    svgIcon="ellipsis-vertical">
            </mat-icon>
        </button>
        <mat-menu
                class="min-w-64"
                xPosition="before"
                yPosition="above"
                #userMenu="matMenu">
            <div
                    class="flex items-center py-2"
                    mat-menu-item
                    disabled>
                <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-sm font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {{ initials() }}
                </div>
                <div class="ml-3 flex min-w-0 flex-auto flex-col select-none">
                    <div class="truncate font-medium">
                        {{ fullName() }}
                    </div>
                    <div class="text-on-surface-variant truncate text-xs">
                        {{ email() }}
                    </div>
                </div>
            </div>
            <mat-divider></mat-divider>
            @if (companyName()) {
                <div class="px-4 py-3">
                    <div class="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                        Comercio
                    </div>
                    <div class="mt-1 truncate text-sm font-medium text-gray-700 dark:text-gray-200">
                        {{ companyName() }}
                    </div>
                </div>
            }
            @if (roleName()) {
                <div class="px-4 pb-3">
                    <div class="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                        Rol
                    </div>
                    <div class="mt-1 truncate text-sm font-medium text-gray-700 dark:text-gray-200">
                        {{ roleName() }}
                    </div>
                </div>
            }
            <mat-divider></mat-divider>
            <button
                    type="button"
                    mat-menu-item
                    [matMenuTriggerFor]="appearanceMenu">
                <mat-icon svgIcon="sun-moon"></mat-icon>
                <span>Apariencia</span>
            </button>
            <mat-divider></mat-divider>
            <button
                    type="button"
                    mat-menu-item
                    (click)="signOut()">
                <mat-icon svgIcon="log-out"></mat-icon>
                <span>Cerrar sesión</span>
            </button>
        </mat-menu>
        <mat-menu #appearanceMenu="matMenu">
            @for (item of schemes; track item.value) {
                <button
                        type="button"
                        mat-menu-item
                        (click)="updateScheme(item.value)">
                    <mat-pseudo-checkbox
                            appearance="minimal"
                            class="mr-2"
                            [state]="scheme() === item.value ? 'checked' : 'unchecked'">
                    </mat-pseudo-checkbox>
                    <span>{{ item.label }}</span>
                </button>
            }
        </mat-menu>
    `,
})
export class UserMenuComponent {
    private readonly _theming = inject(Theming);
    private readonly _sessionService = inject(SessionService);
    private readonly _authService = inject(AuthService);
    private readonly _router = inject(Router);
    protected readonly currentSession = this._sessionService.session;
    protected readonly currentUser = computed(
        () => this.currentSession()?.user ?? null,
    );
    protected readonly fullName = computed(() => {
        const user = this.currentUser();
        if (!user) {
            return 'Usuario FrescoHoy';
        }
        const name = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
        return name || user.username || 'Usuario FrescoHoy';
    });
    protected readonly email = computed(
        () => this.currentUser()?.email ?? 'usuario@frescohoy.ec',
    );
    protected readonly initials = computed(() => {
        const user = this.currentUser();
        if (!user) {
            return 'FH';
        }
        const firstNameInitial = user.firstName?.charAt(0) ?? '';
        const lastNameInitial = user.lastName?.charAt(0) ?? '';
        return `${firstNameInitial}${lastNameInitial}`.toUpperCase() || 'FH';
    });
    protected readonly companyName = computed(
        () =>
            this.currentUser()?.company?.name ??
            this.currentSession()?.application?.name ??
            'FrescoHoy',
    );
    protected readonly roleName = computed(
        () => this.currentSession()?.role?.name ?? 'CUSTOMER',
    );
    protected readonly scheme = computed(() => this._theming.scheme());
    protected readonly schemes: readonly {
        label: string;
        value: Scheme;
    }[] = [
        {
            label: 'Claro',
            value: 'light',
        },
        {
            label: 'Oscuro',
            value: 'dark',
        },
        {
            label: 'Sistema',
            value: 'system',
        },
    ];

    protected updateScheme(scheme: Scheme): void {
        this._theming.scheme.set(scheme);
    }

    protected signOut(): void {
        this._authService.signOut();
        void this._router.navigate(['/auth/sign-in'], {
            replaceUrl: true,
        });
    }
}
