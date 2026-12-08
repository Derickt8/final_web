
export const USER_SUMMARY_ICONS = [
    'user',
    'shield',
    'settings-2',
    'users',
    'briefcase',
    'activity',
    'cpu',
    'layers',
    'key',
    'database',
] as const;

export const GOODS_AND_ASSET_SUMMARY_ICONS = [
    'boxes',
    'circle-check',
    'user-check',
    'wrench',
    'triangle-alert',
    'circle-x',
    'archive',
    'circle-dollar-sign',
] as const;

export const INVENTORY_STOCK_SUMMARY_ICONS = [
    'boxes',
    'circle-check',
    'triangle-alert',
    'circle-x',
] as const;

export const MONITOR_SUMMARY_ICONS = [
    'boxes',
    'triangle-alert',
    'trending-up',
    'shield-alert',
] as const;

export const FEATURE_CATEGORY_BADGE_COLORS = [
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-300',
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300',
    'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/30 dark:text-violet-300',
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300',
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300',
    'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-300',
    'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700 dark:border-fuchsia-900/50 dark:bg-fuchsia-950/30 dark:text-fuchsia-300',
    'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-300',
    'border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900/50 dark:bg-cyan-950/30 dark:text-cyan-300',
    'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/50 dark:bg-orange-950/30 dark:text-orange-300',
] as const;

export const DEFAULT_FEATURE_CATEGORY_BADGE_COLOR =
    'border-gray-200 bg-gray-100 text-gray-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-gray-300' as const;

export type UserSummaryIcon =
    (typeof USER_SUMMARY_ICONS)[number];

export type GoodsAndAssetSummaryIcon =
    (typeof GOODS_AND_ASSET_SUMMARY_ICONS)[number];

export type InventoryStockSummaryIcon =
    (typeof INVENTORY_STOCK_SUMMARY_ICONS)[number];

export type MonitorSummaryIcon =
    (typeof MONITOR_SUMMARY_ICONS)[number];

export type FeatureCategoryBadgeColor =
    (typeof FEATURE_CATEGORY_BADGE_COLORS)[number];

function getDeterministicIndex(value: string, length: number): number {
    let hash = 0;
    for (let index = 0; index < value.length; index++) {
        hash = value.charCodeAt(index) + ((hash << 5) - hash);
    }
    return Math.abs(hash) % length;
}

export function getFeatureCategoryBadgeColor(value?: string | null): string {
    const normalizedValue = value?.trim().toLowerCase() ?? '';
    if (!normalizedValue) {
        return DEFAULT_FEATURE_CATEGORY_BADGE_COLOR;
    }
    const colorIndex = getDeterministicIndex(normalizedValue, FEATURE_CATEGORY_BADGE_COLORS.length);
    return FEATURE_CATEGORY_BADGE_COLORS[colorIndex];
}

export function getUserSummaryIcon(value: string): UserSummaryIcon {
    const normalizedValue = value.trim().toLowerCase();
    const iconIndex = getDeterministicIndex(normalizedValue, USER_SUMMARY_ICONS.length);
    return USER_SUMMARY_ICONS[iconIndex];
}

export function getGoodsAndAssetSummaryIcon(value: string): GoodsAndAssetSummaryIcon {
    const normalizedValue = value.trim().toUpperCase();

    switch (normalizedValue) {
        case 'TOTAL ASSETS':
            return 'boxes';
        case 'AVAILABLE':
            return 'circle-check';
        case 'IN USE':
            return 'user-check';
        case 'MAINTENANCE':
            return 'wrench';
        case 'DAMAGED':
            return 'triangle-alert';
        case 'LOST':
            return 'circle-x';
        case 'RETIRED':
            return 'archive';
        case 'ACQUISITION VALUE':
            return 'circle-dollar-sign';
        default:
            return 'boxes';
    }
}

export function getInventoryStockSummaryIcon(value: string): InventoryStockSummaryIcon {
    const normalizedValue = value.trim().toUpperCase();

    switch (normalizedValue) {
        case 'TOTAL STOCK':
            return 'boxes';
        case 'AVAILABLE STOCK':
            return 'circle-check';
        case 'LOW STOCK':
            return 'triangle-alert';
        case 'OUT OF STOCK':
            return 'circle-x';
        default:
            return 'boxes';
    }
}

export function getInventoryStockSummaryIconClass(value: string): string {
    const normalizedValue = value.trim().toUpperCase();

    switch (normalizedValue) {
        case 'AVAILABLE STOCK':
            return 'text-emerald-600 dark:text-emerald-400';
        case 'LOW STOCK':
            return 'text-amber-600 dark:text-amber-400';
        case 'OUT OF STOCK':
            return 'text-rose-600 dark:text-rose-400';
        case 'TOTAL STOCK':
        default:
            return 'text-[var(--theme-color-primary-600)] dark:text-[var(--theme-color-primary-300)]';
    }
}

export function getInventoryStockSummaryIconBgClass(value: string): string {
    const normalizedValue = value.trim().toUpperCase();

    switch (normalizedValue) {
        case 'AVAILABLE STOCK':
            return 'bg-emerald-50 dark:bg-emerald-950/30';
        case 'LOW STOCK':
            return 'bg-amber-50 dark:bg-amber-950/30';
        case 'OUT OF STOCK':
            return 'bg-rose-50 dark:bg-rose-950/30';
        case 'TOTAL STOCK':
        default:
            return 'bg-[var(--theme-color-primary-50)] dark:bg-[var(--theme-color-primary-950)]';
    }
}

export function getMonitorSummaryIcon(value: string): MonitorSummaryIcon {
    switch (value.trim().toUpperCase()) {
        case 'LOTES ACTIVOS':
            return 'boxes';
        case 'UNIDADES EN RIESGO':
            return 'triangle-alert';
        case 'INGRESOS RESCATADOS':
            return 'trending-up';
        case 'MERMA BLOQUEADA':
            return 'shield-alert';
        default:
            return 'boxes';
    }
}

export function getMonitorSummaryIconClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'UNIDADES EN RIESGO':
            return 'text-amber-600 dark:text-amber-400';
        case 'MERMA BLOQUEADA':
            return 'text-red-600 dark:text-red-400';
        case 'LOTES ACTIVOS':
        case 'INGRESOS RESCATADOS':
        default:
            return 'text-emerald-600 dark:text-emerald-400';
    }
}

export function getMonitorSummaryIconBgClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'UNIDADES EN RIESGO':
            return 'bg-amber-50 dark:bg-amber-950/40';
        case 'MERMA BLOQUEADA':
            return 'bg-red-50 dark:bg-red-950/40';
        case 'LOTES ACTIVOS':
        case 'INGRESOS RESCATADOS':
        default:
            return 'bg-emerald-50 dark:bg-emerald-950/40';
    }
}

export function getCategorySummaryIcon(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'CATEGORÍAS ACTIVAS':
            return 'check';
        case 'CATEGORÍAS INACTIVAS':
            return 'ban';
        case 'TOTAL CATEGORÍAS':
        default:
            return 'tag';
    }
}

export function getCategorySummaryIconClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'CATEGORÍAS ACTIVAS':
            return 'text-emerald-600 dark:text-emerald-400';
        case 'CATEGORÍAS INACTIVAS':
            return 'text-red-600 dark:text-red-400';
        case 'TOTAL CATEGORÍAS':
        default:
            return 'text-blue-600 dark:text-blue-400';
    }
}

export function getCategorySummaryIconBgClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'CATEGORÍAS ACTIVAS':
            return 'bg-emerald-50 dark:bg-emerald-950/40';
        case 'CATEGORÍAS INACTIVAS':
            return 'bg-red-50 dark:bg-red-950/40';
        case 'TOTAL CATEGORÍAS':
        default:
            return 'bg-blue-50 dark:bg-blue-950/40';
    }
}

export function getUnitSummaryIcon(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'PRESENTACIONES ACTIVAS':
            return 'check';
        case 'PRESENTACIONES INACTIVAS':
            return 'ban';
        case 'TOTAL PRESENTACIONES':
        default:
            return 'boxes';
    }
}

export function getUnitSummaryIconClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'PRESENTACIONES ACTIVAS':
            return 'text-emerald-600 dark:text-emerald-400';
        case 'PRESENTACIONES INACTIVAS':
            return 'text-red-600 dark:text-red-400';
        case 'TOTAL PRESENTACIONES':
        default:
            return 'text-amber-600 dark:text-amber-400';
    }
}

export function getUnitSummaryIconBgClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'PRESENTACIONES ACTIVAS':
            return 'bg-emerald-50 dark:bg-emerald-950/40';
        case 'PRESENTACIONES INACTIVAS':
            return 'bg-red-50 dark:bg-red-950/40';
        case 'TOTAL PRESENTACIONES':
        default:
            return 'bg-amber-50 dark:bg-amber-950/40';
    }
}

export function getProductSummaryIcon(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'PRODUCTOS ACTIVOS':
            return 'check';
        case 'PERECEDEROS':
            return 'clock';
        case 'NO PERECEDEROS':
            return 'archive';
        case 'TOTAL PRODUCTOS':
        default:
            return 'package';
    }
}

export function getProductSummaryIconClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'PRODUCTOS ACTIVOS':
            return 'text-emerald-600 dark:text-emerald-400';
        case 'PERECEDEROS':
            return 'text-amber-600 dark:text-amber-400';
        case 'NO PERECEDEROS':
            return 'text-sky-600 dark:text-sky-400';
        case 'TOTAL PRODUCTOS':
        default:
            return 'text-blue-600 dark:text-blue-400';
    }
}

export function getProductSummaryIconBgClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'PRODUCTOS ACTIVOS':
            return 'bg-emerald-50 dark:bg-emerald-950/40';
        case 'PERECEDEROS':
            return 'bg-amber-50 dark:bg-amber-950/40';
        case 'NO PERECEDEROS':
            return 'bg-sky-50 dark:bg-sky-950/40';
        case 'TOTAL PRODUCTOS':
        default:
            return 'bg-blue-50 dark:bg-blue-950/40';
    }
}

export function getProductUnitSummaryIcon(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'PRESENTACIONES ACTIVAS':
            return 'check';
        case 'UNIDADES BASE':
            return 'scale';
        case 'TOTAL PRESENTACIONES':
        default:
            return 'boxes';
    }
}

export function getProductUnitSummaryIconClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'PRESENTACIONES ACTIVAS':
            return 'text-emerald-600 dark:text-emerald-400';
        case 'UNIDADES BASE':
            return 'text-blue-600 dark:text-blue-400';
        case 'TOTAL PRESENTACIONES':
        default:
            return 'text-amber-600 dark:text-amber-400';
    }
}

export function getProductUnitSummaryIconBgClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'PRESENTACIONES ACTIVAS':
            return 'bg-emerald-50 dark:bg-emerald-950/40';
        case 'UNIDADES BASE':
            return 'bg-blue-50 dark:bg-blue-950/40';
        case 'TOTAL PRESENTACIONES':
        default:
            return 'bg-amber-50 dark:bg-amber-950/40';
    }
}

export function getCompanyOfferSummaryIcon(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'UNIDADES EN OFERTA':
            return 'boxes';
        case 'VENTAS EN OFERTA':
            return 'trending-up';
        case 'OFERTAS PUBLICADAS':
        default:
            return 'tag';
    }
}

export function getCompanyOfferSummaryIconClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'UNIDADES EN OFERTA':
            return 'text-amber-600 dark:text-amber-400';
        case 'VENTAS EN OFERTA':
            return 'text-emerald-600 dark:text-emerald-400';
        case 'OFERTAS PUBLICADAS':
        default:
            return 'text-blue-600 dark:text-blue-400';
    }
}

export function getCompanyOfferSummaryIconBgClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'UNIDADES EN OFERTA':
            return 'bg-amber-50 dark:bg-amber-950/40';
        case 'VENTAS EN OFERTA':
            return 'bg-emerald-50 dark:bg-emerald-950/40';
        case 'OFERTAS PUBLICADAS':
        default:
            return 'bg-blue-50 dark:bg-blue-950/40';
    }
}

export function getOfferOrderSummaryIcon(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'UNIDADES VENDIDAS':
            return 'boxes';
        case 'INGRESOS GENERADOS':
            return 'trending-up';
        case 'PEDIDOS DE OFERTAS':
        default:
            return 'shopping-bag';
    }
}

export function getOfferOrderSummaryIconClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'UNIDADES VENDIDAS':
            return 'text-amber-600 dark:text-amber-400';
        case 'INGRESOS GENERADOS':
            return 'text-emerald-600 dark:text-emerald-400';
        case 'PEDIDOS DE OFERTAS':
        default:
            return 'text-blue-600 dark:text-blue-400';
    }
}

export function getOfferOrderSummaryIconBgClass(value: string): string {
    switch (value.trim().toUpperCase()) {
        case 'UNIDADES VENDIDAS':
            return 'bg-amber-50 dark:bg-amber-950/40';
        case 'INGRESOS GENERADOS':
            return 'bg-emerald-50 dark:bg-emerald-950/40';
        case 'PEDIDOS DE OFERTAS':
        default:
            return 'bg-blue-50 dark:bg-blue-950/40';
    }
}

