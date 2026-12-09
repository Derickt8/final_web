import type { IsActiveMatchOptions } from '@angular/router';
import type { UserRole } from '@/app/core/auth/auth.types';

export type NavigationItem = {
    id: string;
    label: string;
    description?: string;
    route?: string;
    icon?: string;
    badge?: string;
    roles?: readonly UserRole[];
    children?: NavigationItem[];
    disabled?: boolean;
    expanded?: boolean;
    activeOptions?: { exact: boolean } | IsActiveMatchOptions;
};

export const NAVIGATION: NavigationItem[] = [
    {
        id: 'catalogs',
        label: 'Catálogos',
        description: 'Tablas base del sistema',
        roles: ['ADMIN'],
        children: [
            {
                id: 'catalogs.categories',
                label: 'Categorías',
                icon: 'tags',
                route: '/categories',
                roles: ['ADMIN'],
            },
            {
                id: 'catalogs.units',
                label: 'Unidades',
                icon: 'scale',
                route: '/units',
                roles: ['ADMIN'],
            },
            {
                id: 'catalogs.payment-methods',
                label: 'Métodos de Pago',
                icon: 'credit-card',
                route: '/payment-methods',
                roles: ['ADMIN'],
            },
            {
                id: 'catalogs.products',
                label: 'Productos',
                icon: 'package',
                route: '/products',
                roles: ['ADMIN'],
            },
        ],
    },
    {
        id: 'operations',
        label: 'Operación',
        description: 'Stock, reglas y ventas',
        roles: ['ADMIN', 'CUSTOMER'],
        children: [
            {
                id: 'operations.inventory',
                label: 'Inventario y Caducidad',
                icon: 'warehouse',
                route: '/inventory',
                roles: ['ADMIN'],
            },
            {
                id: 'operations.discount-rules',
                label: 'Reglas de Descuento',
                icon: 'percent',
                route: '/discount-rules',
                roles: ['ADMIN'],
            },
            {
                id: 'operations.sales',
                label: 'Ventas y Simulador',
                icon: 'shopping-cart',
                badge: 'FEFO',
                route: '/sales',
                roles: ['ADMIN', 'CUSTOMER'],
            },
        ],
    },
    {
        id: 'security',
        label: 'Seguridad',
        description: 'Cuentas y roles',
        roles: ['ADMIN'],
        children: [
            {
                id: 'security.users',
                label: 'Usuarios',
                icon: 'users',
                route: '/users',
                roles: ['ADMIN'],
            },
        ],
    },
];
