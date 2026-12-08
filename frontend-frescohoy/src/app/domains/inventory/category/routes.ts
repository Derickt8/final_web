import type { Routes } from '@angular/router';

export default [
    {
        path: 'list-categories',
        loadComponent: () => import('./list-categories/list-categories'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'list-categories',
    },
] as Routes;
