import type { Routes } from '@angular/router';

export default [
    {
        path: 'list-inventory-movement',
        loadComponent: () =>
            import('./list-inventory-movements/list-inventory-movements'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'list-inventory-movement',
    },
] as Routes;
