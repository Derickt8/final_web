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
}

export const NAVIGATION: NavigationItem[] = [
    {
        id: 'administration',
        label: 'Administración',
        description: 'Realice la administración',
        roles: ['ADMIN'],
        children: [
            {
                id: 'administration.menu',
                label: 'Administración',
                icon: 'settings',
                roles: ['ADMIN'],
                children: [
                    {
                        id: 'administration.param.unit',
                        label: 'Unidades / Presentaciones',
                        icon: 'scale',
                        route: '/administration/unit/list-units',
                        roles: ['ADMIN'],
                    },
                ],
            },
        ],
    },
    {
        id: 'inventory',
        label: 'Inventario',
        description: 'Administre productos y stock',
        roles: ['ADMIN'],
        children: [
            {
                id: 'inventory.menu',
                label: 'Inventario',
                icon: 'package',
                roles: ['ADMIN'],
                children: [
                    {
                        id: 'inventory.category',
                        label: 'Categorías',
                        icon: 'tags',
                        route: '/inventory/category/list-categories',
                        roles: ['ADMIN'],
                    },
                    {
                        id: 'inventory.products',
                        label: 'Productos',
                        icon: 'package',
                        route: '/inventory/products/list-products',
                        roles: ['ADMIN'],
                    },
                    {
                        id: 'inventory.product-unit',
                        label: 'Presentaciones de Producto',
                        icon: 'ruler',
                        route: '/inventory/product-unit/list-product-unit',
                        roles: ['ADMIN'],
                    },
                    {
                        id: 'inventory.monitor',
                        label: 'Lotes y Vencimientos',
                        icon: 'warehouse',
                        route: '/inventory/monitor',
                        roles: ['ADMIN'],
                    },
                    {
                        id: 'inventory.dispatch',
                        label: 'Salidas de Stock',
                        icon: 'arrow-right-left',
                        route: '/inventory/dispatch',
                        roles: ['ADMIN'],
                    },
                    {
                        id: 'inventory.movements',
                        label: 'Movimientos',
                        icon: 'clipboard-list',
                        route: '/inventory/inventory-movement/list-inventory-movement',
                        roles: ['ADMIN'],
                    },
                ],
            },
        ],
    },
    {
        id: 'commercial',
        label: 'Comercial',
        description: 'Gestione ofertas y compras',
        roles: ['ADMIN', 'CUSTOMER'],
        children: [
            {
                id: 'commercial.menu',
                label: 'Ofertas y Ventas',
                icon: 'shopping-cart',
                roles: ['ADMIN', 'CUSTOMER'],
                children: [
                    {
                        id: 'commercial.publishOffers',
                        label: 'Publicar Ofertas',
                        icon: 'tag',
                        route: '/commercial/publish-offers',
                        roles: ['ADMIN'],
                    },
                    {
                        id: 'commercial.offerOrders',
                        label: 'Pedidos de Ofertas',
                        icon: 'clipboard-list',
                        route: '/commercial/offer-orders',
                        roles: ['ADMIN'],
                    },
                    {
                        id: 'marketplace.offers',
                        label: 'Comprar Ofertas',
                        icon: 'leaf',
                        badge: 'HOY',
                        route: '/marketplace/offers',
                        roles: ['CUSTOMER'],
                    },
                    {
                        id: 'marketplace.rescues',
                        label: 'Mis Compras',
                        icon: 'shopping-bag',
                        route: '/marketplace/my-rescues',
                        roles: ['CUSTOMER'],
                    },
                ],
            },
        ],
    },
];
