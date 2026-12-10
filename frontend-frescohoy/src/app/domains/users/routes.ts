import type { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () => import('./features/list-users/list-users'),
    },
] as Routes;
