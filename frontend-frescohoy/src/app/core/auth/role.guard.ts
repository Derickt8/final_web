import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import type { UserRole } from './auth.types';
import { SessionService } from './session.service';

export function roleGuard(allowedRoles: readonly UserRole[]): CanActivateFn {
    return () => {
        const sessionService = inject(SessionService);
        const router = inject(Router);

        if (!sessionService.isAuthenticated) {
            sessionService.clearSession();
            return router.createUrlTree(['/auth/sign-in']);
        }

        const currentRole = sessionService.userRole;
        if (currentRole && allowedRoles.includes(currentRole)) {
            return true;
        }

        const fallbackRoute = sessionService.isAdmin ? '/inventory' : '/sales';
        return router.createUrlTree([fallbackRoute]);
    };
}
