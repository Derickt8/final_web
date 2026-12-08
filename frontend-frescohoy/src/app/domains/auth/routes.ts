import { Routes } from '@angular/router';

export default [
    {
        path: 'sign-in',
        loadComponent: () => import('./features/sign-in/sign-in'),
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'sign-in',
    },
] as Routes;
