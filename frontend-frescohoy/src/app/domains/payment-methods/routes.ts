import type { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () =>
            import('./features/list-payment-methods/list-payment-methods'),
    },
] as Routes;
