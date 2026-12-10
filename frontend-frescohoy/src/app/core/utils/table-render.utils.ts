import type { CellRenderResult } from '@/app/core/utils/index.type';

export const STANDARD_DIALOG_CONFIG = {
    width: '750px',
    maxWidth: '95vw',
    maxHeight: '90vh',
    disableClose: true,
    autoFocus: false,
    restoreFocus: true,
} as const;

export const TABLE_ACTION_CLASSES = {
    edit: 'cursor-pointer rounded-xl border border-gray-200 p-2 text-gray-600 transition-colors hover:bg-gray-100 dark:border-zinc-700 dark:text-gray-300 dark:hover:bg-zinc-800',
    status: 'cursor-pointer rounded-xl border border-gray-200 p-2 text-amber-600 transition-colors hover:bg-amber-50 dark:border-zinc-700 dark:hover:bg-amber-950/30',
    delete: 'cursor-pointer rounded-xl border border-gray-200 p-2 text-red-600 transition-colors hover:bg-red-50 dark:border-zinc-700 dark:hover:bg-red-950/30',
} as const;

export function buildStatusCellRender(
    isActive: boolean,
    activeLabel = 'Activo',
    inactiveLabel = 'Inactivo',
): CellRenderResult {
    return {
        text: isActive ? activeLabel : inactiveLabel,
        class: isActive
            ? 'inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-600 dark:bg-zinc-800 dark:text-gray-400',
    };
}

export function formatLocaleDate(isoDate?: string | null): string {
    if (!isoDate) {
        return '—';
    }
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
        return isoDate;
    }
    return parsed.toLocaleDateString('es-EC', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}
