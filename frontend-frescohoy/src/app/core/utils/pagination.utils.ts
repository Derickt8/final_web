import type { PaginationResponse } from '@/app/core/utils/status.type';

export function paginateAndFilter<T>(
    items: T[],
    page: number,
    limit: number,
    search: string,
    matcher: (item: T, normalizedTerm: string) => boolean,
    predicate?: (item: T) => boolean,
): PaginationResponse<T> {
    const normalizedTerm = search.trim().toLowerCase();
    const filtered = items.filter((item) => {
        if (predicate && !predicate(item)) {
            return false;
        }
        if (!normalizedTerm) {
            return true;
        }
        return matcher(item, normalizedTerm);
    });
    const safeLimit = Math.max(1, limit);
    const safePage = Math.max(1, page);
    const start = (safePage - 1) * safeLimit;
    return {
        data: filtered.slice(start, start + safeLimit),
        total: filtered.length,
        page: safePage,
        limit: safeLimit,
    };
}
