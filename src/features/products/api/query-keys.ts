import type { ListRequest } from '@/features/products/model/list-request';
import { normalizeSearch } from '@/features/products/model/product-filters';

type PageRequest = Extract<ListRequest, { kind: 'page' }>;

// A key holds only what is sent to DummyJSON (ADR 00007, "Freshness and the same query").
// Filters the client applies, such as the price range, are left out, so changing them uses the cached response.
export const productKeys = {
    all: ['products'] as const,
    page: ({ category, sortBy, order, page }: PageRequest) =>
        ['products', 'page', { category, sortBy, order, page }] as const,
    search: (q: string) =>
        ['products', 'search', { q: normalizeSearch(q) }] as const,
    full: () => ['products', 'all'] as const,
    detail: (id: number) => ['products', 'detail', id] as const,
};

export const categoryKeys = { all: ['categories'] as const };
