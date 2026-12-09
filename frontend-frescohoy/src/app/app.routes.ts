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
                loadComponent: () =>
                    import('@/app/domains/categories/categories.page'),
            },
            {
                path: 'units',
                canActivate: [roleGuard(['ADMIN'])],
                loadComponent: () => import('@/app/domains/units/units.page'),
            },
            {
                path: 'payment-methods',
                canActivate: [roleGuard(['ADMIN'])],
                loadComponent: () =>
                    import('@/app/domains/payment-methods/payment-methods.page'),
            },
            {
                path: 'products',
                canActivate: [roleGuard(['ADMIN'])],
                loadComponent: () =>
                    import('@/app/domains/products/products.page'),
            },
            {
                path: 'inventory',
                canActivate: [roleGuard(['ADMIN'])],
                loadComponent: () =>
                    import('@/app/domains/inventory/inventory.page'),
            },
            {
                path: 'discount-rules',
                canActivate: [roleGuard(['ADMIN'])],
                loadComponent: () =>
                    import('@/app/domains/discount-rules/discount-rules.page'),
            },
            {
                path: 'sales',
                canActivate: [roleGuard(['ADMIN', 'CUSTOMER'])],
                loadComponent: () => import('@/app/domains/sales/sales.page'),
            },
            {
                path: 'users',
                canActivate: [roleGuard(['ADMIN'])],
                loadComponent: () => import('@/app/domains/users/users.page'),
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
