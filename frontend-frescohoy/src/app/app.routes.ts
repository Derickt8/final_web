import type { Routes } from '@angular/router';
import { authGuard } from '@/app/core/auth/auth.guard';
import { guestGuard } from '@/app/core/auth/guest.guard';
import { roleGuard } from '@/app/core/auth/role.guard';
import { AdminLayout } from '@/app/domains/admin/layout/layout';

export const routes: Routes = [
    {
        path: 'auth',
        canActivate: [guestGuard],
        loadChildren: () => import('@/app/domains/auth/routes'),
    },
    {
        path: '',
        component: AdminLayout,
        canActivate: [authGuard],
        children: [
            {
                path: 'categories',
                canActivate: [roleGuard(['ADMIN'])],
                loadChildren: () => import('@/app/domains/categories/routes'),
            },
            {
                path: 'units',
                canActivate: [roleGuard(['ADMIN'])],
                loadChildren: () => import('@/app/domains/units/routes'),
            },
            {
                path: 'payment-methods',
                canActivate: [roleGuard(['ADMIN'])],
                loadChildren: () =>
                    import('@/app/domains/payment-methods/routes'),
            },
            {
                path: 'products',
                canActivate: [roleGuard(['ADMIN'])],
                loadChildren: () => import('@/app/domains/products/routes'),
            },
            {
                path: 'inventory',
                canActivate: [roleGuard(['ADMIN'])],
                loadChildren: () => import('@/app/domains/inventory/routes'),
            },
            {
                path: 'discount-rules',
                canActivate: [roleGuard(['ADMIN'])],
                loadChildren: () =>
                    import('@/app/domains/discount-rules/routes'),
            },
            {
                path: 'sales',
                canActivate: [roleGuard(['ADMIN', 'CUSTOMER'])],
                loadChildren: () => import('@/app/domains/sales/routes'),
            },
            {
                path: 'users',
                canActivate: [roleGuard(['ADMIN'])],
                loadChildren: () => import('@/app/domains/users/routes'),
            },
            {
                path: '',
                pathMatch: 'full',
                redirectTo: 'inventory',
            },
        ],
    },
    {
        path: '**',
        redirectTo: 'auth/sign-in',
    },
];
