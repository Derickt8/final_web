import type { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () => import('./features/list-inventory/list-inventory'),
    },
] as Routes;
