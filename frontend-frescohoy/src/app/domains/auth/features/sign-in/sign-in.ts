import type { Observable } from 'rxjs';
import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import {
    form,
    FormField,
    required,
    submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    catchError,
    finalize,
    firstValueFrom,
    throwError,
    timeout,
} from 'rxjs';
import type { SignInCredentials, SignInResponse } from '@/app/core/auth/auth.types';
import { AuthService } from '@/app/core/auth/auth.service';
import { SessionService } from '@/app/core/auth/session.service';
import { environment } from '@/environments/environment';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-auth-sign-in',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatButtonModule,
        MatIconModule,
        FormField,
    ],
    templateUrl: './sign-in.html',
})
export default class AuthSignInComponent implements OnInit {
    private readonly _router = inject(Router);
    private readonly _activatedRoute = inject(ActivatedRoute);
    private readonly _authService = inject(AuthService);
    private readonly _spinner = inject(NgxSpinnerService);
    private readonly _sessionService = inject(SessionService);

    protected readonly isSubmittingSignIn = signal(false);
    protected readonly signInFormModel = signal({
        identification: 'admin@frescohoy.ec',
        password: 'Admin1234*',
    });
    protected readonly signInForm = form(this.signInFormModel, (formField) => {
        required(formField.identification, {
            message: 'Debe ingresar su correo o identificación',
        });
        required(formField.password, {
            message: 'Debe ingresar su contraseña',
        });
    });

    ngOnInit(): void {
        if (this._sessionService.isAuthenticated) {
            const targetRoute = this._sessionService.isAdmin
                ? '/inventory/monitor'
                : '/marketplace/offers';
            void this._router.navigateByUrl(targetRoute);
            return;
        }
        if (this._sessionService.isTokenExpired) {
            this._sessionService.clearSession();
        }
    }

    protected fillDemoCredentials(identification: string, password: string): void {
        this.signInFormModel.set({
            identification,
            password,
        });
    }

    protected signIn(event: Event): void {
        event.preventDefault();
        void submit(this.signInForm, async () => {
            this.isSubmittingSignIn.set(true);
            this._spinner.show();
            try {
                const credentials: SignInCredentials = {
                    identification: this.signInFormModel().identification.trim(),
                    alias: environment.alias,
                    password: this.signInFormModel().password,
                };
                const response = await firstValueFrom(
                    this.signIn$(credentials).pipe(
                        timeout(15000),
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return throwError(() => error);
                        }),
                        finalize(() => {
                            this._spinner.hide();
                        }),
                    ),
                );
                const returnUrl =
                    this._activatedRoute.snapshot.queryParamMap.get('returnUrl');
                const defaultUrl =
                    response.role.name === 'ADMIN'
                        ? '/inventory/monitor'
                        : '/marketplace/offers';
                const redirectUrl =
                    returnUrl &&
                    returnUrl.startsWith('/') &&
                    !returnUrl.startsWith('/auth')
                        ? returnUrl
                        : defaultUrl;
                await this._router.navigateByUrl(redirectUrl);
            } finally {
                this.isSubmittingSignIn.set(false);
            }
        });
    }

    private signIn$(credentials: SignInCredentials): Observable<SignInResponse> {
        return this._authService.signIn(credentials);
    }
}
