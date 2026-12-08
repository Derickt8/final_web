import type { Routes } from '@angular/router';
import { roleGuard } from '@/app/core/auth/role.guard';

export default [
    {
        path: 'offers',
        canActivate: [roleGuard(['CUSTOMER'])],
        loadComponent: () =>
            import('./list-marketplace-offers/list-marketplace-offers'),
    },
    {
        path: 'my-rescues',
        canActivate: [roleGuard(['CUSTOMER'])],
        loadComponent: () =>
            import('./list-customer-rescues/list-customer-rescues'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'offers',
    },
] as Routes;
