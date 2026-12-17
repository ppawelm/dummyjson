import type { Product } from './product';

export const PAGE_SIZE = 10;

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
};

const collator = new Intl.Collator('en', { numeric: true });

export function normalizeSearch(q: string | undefined): string {
    return (q ?? '').trim().toLowerCase();
}

export function filterProducts(
    products: Product[],
    filters: ProductFilters,
): Product[] {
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
    products: Product[],
    sortBy?: SortBy,
    order: SortOrder = 'asc',
): Product[] {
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

export function paginate<T>(
    items: T[],
    page: number,
): { rows: T[]; total: number; page: number; pageCount: number } {
    const total = items.length;
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const current = Math.min(Math.max(1, page), pageCount);
    const start = (current - 1) * PAGE_SIZE;
    return {
        rows: items.slice(start, start + PAGE_SIZE),
        total,
        page: current,
        pageCount,
    };
}
