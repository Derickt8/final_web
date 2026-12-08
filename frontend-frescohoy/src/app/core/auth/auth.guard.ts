import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from './session.service';

export const authGuard: CanActivateFn = (_route, state) => {
    const sessionService = inject(SessionService);
    const router = inject(Router);
    if (sessionService.isAuthenticated) {
        return true;
    }
    sessionService.clearSession();
    return router.createUrlTree(['/auth/sign-in'], {
        queryParams: {
            returnUrl: state.url,
        },
    });
};