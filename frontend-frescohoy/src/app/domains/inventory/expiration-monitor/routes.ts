import type { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () =>
            import('./list-expiration-monitor/list-expiration-monitor'),
    },
] as Routes;
