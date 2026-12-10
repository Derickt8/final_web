import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
} from '@angular/core';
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
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatDivider,
        MatIcon,
        MatMenu,
        MatMenuItem,
        MatPseudoCheckbox,
        MatMenuTrigger,
    ],
    templateUrl: './user.html',
    styleUrl: './user.css',
})
export class UserMenuComponent {
    private readonly _theming = inject(Theming);
    private readonly _sessionService = inject(SessionService);
    private readonly _authService = inject(AuthService);
    private readonly _router = inject(Router);
    protected readonly currentUser = this._sessionService.userSignal;
    protected readonly fullName = computed(
        () => this.currentUser()?.fullName ?? 'Usuario FrescoHoy',
    );
    protected readonly email = computed(
        () => this.currentUser()?.email ?? 'usuario@frescohoy.com',
    );
    protected readonly initials = computed(() => {
        const parts = (this.currentUser()?.fullName ?? '')
            .trim()
            .split(/\s+/)
            .filter(Boolean);
        if (parts.length === 0) {
            return 'FH';
        }
        return parts
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join('');
    });
    protected readonly roleName = computed(
        () => this.currentUser()?.role ?? 'CUSTOMER',
    );
    protected readonly scheme = computed(() => this._theming.scheme());
    protected readonly schemes: readonly { label: string; value: Scheme }[] = [
        { label: 'Claro', value: 'light' },
        { label: 'Oscuro', value: 'dark' },
        { label: 'Sistema', value: 'system' },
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
