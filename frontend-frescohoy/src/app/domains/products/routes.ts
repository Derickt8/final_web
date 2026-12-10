import type { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () => import('./features/list-products/list-products'),
    },
] as Routes;
