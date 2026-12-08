import type { Routes } from '@angular/router';

export default [
    {
        path: 'list-product-unit',
        loadComponent: () => import('./list-product-unit/list-product-unit'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'list-product-unit',
    },
] as Routes;
