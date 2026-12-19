import type { PageRequest } from '@/features/products/model/list-request';

// A key holds only what is sent to DummyJSON (ADR 00007, "Freshness and the same query").
// Filters the client applies, such as the price range, are left out, so changing them uses the cached response.
export const productKeys = {
    page: ({ category, sortBy, order, page, pageSize }: PageRequest) =>
        [
            'products',
            'page',
            { category, sortBy, order, page, pageSize },
        ] as const,
    /** `q` is already normalised by `chooseListRequest`, so `Phone` and `phone` share one key. */
    search: (q: string) => ['products', 'search', { q }] as const,
    full: ['products', 'all'] as const,
    detail: (id: number) => ['products', 'detail', id] as const,
};

export const categoryKeys = { all: ['categories'] as const };
