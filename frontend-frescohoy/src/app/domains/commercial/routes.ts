import type { Routes } from '@angular/router';
import { roleGuard } from '@/app/core/auth/role.guard';

export default [
    {
        path: 'publish-offers',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
            import('./publish-offers/list-company-offers/list-company-offers'),
    },
    {
        path: 'offer-orders',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
            import('./offer-orders/list-offer-orders/list-offer-orders'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'publish-offers',
    },
] as Routes;
