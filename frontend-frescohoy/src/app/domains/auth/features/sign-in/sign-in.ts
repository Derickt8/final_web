import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { catchError, finalize, firstValueFrom, throwError, timeout } from 'rxjs';
import { AuthService } from '@/app/core/auth/auth.service';
import { SessionService } from '@/app/core/auth/session.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-auth-sign-in',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './sign-in.html',
    styleUrl: './sign-in.css',
})
export default class AuthSignInComponent implements OnInit {
    private readonly _router = inject(Router);
    private readonly _activatedRoute = inject(ActivatedRoute);
    private readonly _authService = inject(AuthService);
    private readonly _spinner = inject(NgxSpinnerService);
    private readonly _sessionService = inject(SessionService);

    protected readonly mode = signal<'login' | 'register'>('login');
    protected readonly isSubmitting = signal(false);
    protected readonly fullName = signal('');
    protected readonly email = signal('admin@frescohoy.com');
    protected readonly password = signal('Admin123*');

    ngOnInit(): void {
        if (this._sessionService.isAuthenticated) {
            const target = this._sessionService.isAdmin ? '/inventory' : '/sales';
            void this._router.navigateByUrl(target);
            return;
        }
        if (this._sessionService.isTokenExpired) {
            this._sessionService.clearSession();
        }
    }

    protected switchMode(nextMode: 'login' | 'register'): void {
        this.mode.set(nextMode);
        if (nextMode === 'register') {
            this.fullName.set('');
            this.email.set('');
            this.password.set('');
        } else {
            this.email.set('admin@frescohoy.com');
            this.password.set('Admin123*');
        }
    }

    protected fillDemoCredentials(email: string, password: string): void {
        this.mode.set('login');
        this.email.set(email);
        this.password.set(password);
    }

    protected async submitForm(event: Event): Promise<void> {
        event.preventDefault();
        const email = this.email().trim();
        const password = this.password();

        if (!email || !password) {
            void SwalAlertService.showWarning(
                'Debe ingresar correo y contraseña.',
            );
            return;
        }

        if (this.mode() === 'register' && !this.fullName().trim()) {
            void SwalAlertService.showWarning(
                'Debe ingresar su nombre completo.',
            );
            return;
        }

        this.isSubmitting.set(true);
        this._spinner.show();
        try {
            const request$ =
                this.mode() === 'login'
                    ? this._authService.login({ email, password })
                    : this._authService.register({
                          fullName: this.fullName().trim(),
                          email,
                          password,
                      });

            const response = await firstValueFrom(
                request$.pipe(
                    timeout(15000),
                    catchError((error: HttpErrorResponse) => {
                        void SwalAlertService.showError(
                            ErrorUtils.getErrorMessage(error),
                        );
                        return throwError(() => error);
                    }),
                    finalize(() => this._spinner.hide()),
                ),
            );

            const returnUrl =
                this._activatedRoute.snapshot.queryParamMap.get('returnUrl');
            const defaultUrl =
                response.user.role === 'ADMIN' ? '/inventory' : '/sales';
            const redirectUrl =
                returnUrl &&
                returnUrl.startsWith('/') &&
                !returnUrl.startsWith('/auth')
                    ? returnUrl
                    : defaultUrl;

            await this._router.navigateByUrl(redirectUrl);
        } finally {
            this.isSubmitting.set(false);
        }
    }
}
