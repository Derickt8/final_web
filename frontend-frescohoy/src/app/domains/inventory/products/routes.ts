import type { Routes } from '@angular/router';

export default [
    {
        path: 'list-products',
        loadComponent: () => import('./list-products/list-products'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'list-products',
    },
] as Routes;
