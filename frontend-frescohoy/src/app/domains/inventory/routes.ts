import type { Routes } from '@angular/router';
import { roleGuard } from '@/app/core/auth/role.guard';

export default [
    {
        path: 'category',
        canActivate: [roleGuard(['ADMIN'])],
        loadChildren: () => import('./category/routes'),
    },
    {
        path: 'products',
        canActivate: [roleGuard(['ADMIN'])],
        loadChildren: () => import('./products/routes'),
    },
    {
        path: 'product-unit',
        canActivate: [roleGuard(['ADMIN'])],
        loadChildren: () => import('./product-unit/routes'),
    },
    {
        path: 'monitor',
        canActivate: [roleGuard(['ADMIN'])],
        loadChildren: () => import('./expiration-monitor/routes'),
    },
    {
        path: 'dispatch',
        canActivate: [roleGuard(['ADMIN'])],
        loadChildren: () => import('./expiration-dispatch/routes'),
    },
    {
        path: 'movements',
        canActivate: [roleGuard(['ADMIN'])],
        loadChildren: () => import('./inventory-movements/routes'),
    },
    {
        path: 'inventory-movement',
        canActivate: [roleGuard(['ADMIN'])],
        loadChildren: () => import('./inventory-movements/routes'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'monitor',
    },
] as Routes;
