import type { Routes } from '@angular/router';

export default [
    {
        path: 'list-units',
        loadComponent: () => import('./list-units/list-units'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'list-units',
    },
] as Routes;
