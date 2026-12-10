import type { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () => import('./features/sales-pos/sales-pos'),
    },
] as Routes;
