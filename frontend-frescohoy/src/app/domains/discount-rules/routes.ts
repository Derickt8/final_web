import type { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () =>
            import('./features/list-discount-rules/list-discount-rules'),
    },
] as Routes;
