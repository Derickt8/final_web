import type { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () =>
            import('./features/list-categories/list-categories'),
    },
] as Routes;
