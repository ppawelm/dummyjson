import type { ProductSummary } from './product';

export const PAGE_SIZES = [10, 20, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
/** The default page size. */
export const PAGE_SIZE: PageSize = 10;

export type SortBy = 'title' | 'price';
export type SortOrder = 'asc' | 'desc';

export type ProductFilters = {
    q?: string;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: SortBy;
    order?: SortOrder;
    page: number;
    /** Rows per page. Left out means `PAGE_SIZE`. */
    pageSize?: PageSize;
};

const collator = new Intl.Collator('en', { numeric: true });

export function normalizeSearch(q: string | undefined): string {
    return (q ?? '').trim().toLowerCase();
}

export function filterProducts(
    products: ProductSummary[],
    filters: ProductFilters,
): ProductSummary[] {
    const q = normalizeSearch(filters.q);
    const { category, minPrice, maxPrice } = filters;
    return products.filter(
        (p) =>
            (q === '' || p.title.toLowerCase().includes(q)) &&
            (category === undefined || p.category === category) &&
            (minPrice === undefined || p.price >= minPrice) &&
            (maxPrice === undefined || p.price <= maxPrice),
    );
}

export function sortProducts(
    products: ProductSummary[],
    sortBy?: SortBy,
    order: SortOrder = 'asc',
): ProductSummary[] {
    const direction = order === 'desc' ? -1 : 1;
    return [...products].sort((a, b) => {
        if (sortBy !== undefined) {
            const diff =
                sortBy === 'title'
                    ? collator.compare(a.title, b.title)
                    : a.price - b.price;
            if (diff !== 0) {
                return diff * direction;
            }
        }
        return a.id - b.id;
    });
}

/** The page clamped to the pages that exist, of which there is always at least one. */
export function pageInfo(
    total: number,
    page: number,
    pageSize: number = PAGE_SIZE,
): { page: number; pageCount: number } {
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    return { page: Math.min(Math.max(1, page), pageCount), pageCount };
}

export function paginate<T>(
    items: T[],
    page: number,
    pageSize: number = PAGE_SIZE,
): { rows: T[]; total: number; page: number; pageCount: number } {
    const total = items.length;
    const info = pageInfo(total, page, pageSize);
    const start = (info.page - 1) * pageSize;
    return { rows: items.slice(start, start + pageSize), total, ...info };
}
