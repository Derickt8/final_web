import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { SessionService } from './session.service';

export const guestGuard: CanActivateFn = () => {
    const sessionService = inject(SessionService);
    const router = inject(Router);

    if (sessionService.isAuthenticated) {
        const targetRoute = sessionService.isAdmin
            ? '/inventory/monitor'
            : '/marketplace/offers';
        return router.createUrlTree([targetRoute]);
    }

    return true;
};
