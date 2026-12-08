import type { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () =>
            import('./simulate-expiration-dispatch/simulate-expiration-dispatch'),
    },
] as Routes;
