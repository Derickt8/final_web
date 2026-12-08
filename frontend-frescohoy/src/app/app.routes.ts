import type { Routes } from '@angular/router';
import { authGuard } from '@/app/core/auth/auth.guard';
import { guestGuard } from '@/app/core/auth/guest.guard';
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
                path: 'administration',
                loadChildren: () => import('@/app/domains/administration/routes'),
            },
            {
                path: 'inventory',
                loadChildren: () => import('@/app/domains/inventory/routes'),
            },
            {
                path: 'commercial',
                loadChildren: () => import('@/app/domains/commercial/routes'),
            },
            {
                path: 'marketplace',
                loadChildren: () => import('@/app/domains/marketplace/routes'),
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
