import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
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
    minLength,
    required,
    submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { catchError, finalize, firstValueFrom, throwError, timeout } from 'rxjs';
import type {
    AuthResponse,
    LoginPayload,
    RegisterPayload,
} from '@/app/core/auth/auth.types';
import { AuthService } from '@/app/core/auth/auth.service';
import { SessionService } from '@/app/core/auth/session.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-auth-sign-in',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommonModule, FormField, MatButtonModule, MatIconModule],
    templateUrl: './sign-in.html',
    styleUrl: './sign-in.css',
})
export default class AuthSignInComponent implements OnInit {
    private readonly _router = inject(Router);
    private readonly _activatedRoute = inject(ActivatedRoute);
    private readonly _authService = inject(AuthService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _sessionService = inject(SessionService);

    protected readonly modeAuth = signal<'login' | 'register'>('login');
    protected readonly isSubmittingAuth = signal(false);
    protected readonly signInAuthModel = signal({
        fullName: '',
        email: 'admin@frescohoy.com',
        password: 'Admin123*',
    });

    protected readonly signInAuthForm = form(this.signInAuthModel, (field) => {
        required(field.fullName, {
            message: 'El nombre completo es obligatorio',
            when: () => this.modeAuth() === 'register',
        });
        required(field.email, { message: 'El correo es obligatorio' });
        email(field.email, { message: 'Debe ingresar un correo válido' });
        required(field.password, { message: 'La contraseña es obligatoria' });
        minLength(field.password, 6, {
            message: 'La contraseña debe tener al menos 6 caracteres',
        });
    });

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

    protected switchModeAuth(nextMode: 'login' | 'register'): void {
        this.modeAuth.set(nextMode);
        if (nextMode === 'register') {
            this.signInAuthModel.set({
                fullName: '',
                email: '',
                password: '',
            });
        } else {
            this.signInAuthModel.set({
                fullName: '',
                email: 'admin@frescohoy.com',
                password: 'Admin123*',
            });
        }
    }

    protected submitAuthForm(event: Event): void {
        event.preventDefault();
        void submit(this.signInAuthForm, {
            action: async () => {
                const model = this.signInAuthModel();
                const trimmedEmail = model.email.trim();
                const passwordValue = model.password;

                this.isSubmittingAuth.set(true);
                void this._ngxSpinnerService.show();
                try {
                    const request$ =
                        this.modeAuth() === 'login'
                            ? this.loginAuth$({
                                  email: trimmedEmail,
                                  password: passwordValue,
                              })
                            : this.registerAuth$({
                                  fullName: model.fullName.trim(),
                                  email: trimmedEmail,
                                  password: passwordValue,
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
                            finalize(() => void this._ngxSpinnerService.hide()),
                        ),
                    );

                    const returnUrl =
                        this._activatedRoute.snapshot.queryParamMap.get(
                            'returnUrl',
                        );
                    const defaultUrl =
                        response.user.role === 'ADMIN'
                            ? '/inventory'
                            : '/sales';
                    const redirectUrl =
                        returnUrl &&
                        returnUrl.startsWith('/') &&
                        !returnUrl.startsWith('/auth')
                            ? returnUrl
                            : defaultUrl;

                    await this._router.navigateByUrl(redirectUrl);
                } finally {
                    this.isSubmittingAuth.set(false);
                }
            },
            onInvalid: () => {
                this.signInAuthForm.fullName().markAsTouched();
                this.signInAuthForm.email().markAsTouched();
                this.signInAuthForm.password().markAsTouched();
            },
        });
    }

    private loginAuth$(payload: LoginPayload): Observable<AuthResponse> {
        return this._authService.login(payload);
    }

    private registerAuth$(payload: RegisterPayload): Observable<AuthResponse> {
        return this._authService.register(payload);
    }
}
