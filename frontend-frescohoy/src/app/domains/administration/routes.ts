import type { Routes } from '@angular/router';
import { roleGuard } from '@/app/core/auth/role.guard';

export default [
    {
        path: 'unit',
        canActivate: [roleGuard(['ADMIN'])],
        loadChildren: () => import('./unit/routes'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'unit',
    },
] as Routes;
