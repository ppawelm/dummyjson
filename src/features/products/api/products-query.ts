import { useQuery, type QueryKey } from '@tanstack/react-query';
import {
    getProductPage,
    getProducts,
    searchProducts,
} from '@/lib/api-client/products/api';
import type {
    ListRequest,
    ListResponse,
    PageRequest,
} from '@/features/products/model/list-request';
import { PAGE_SIZE } from '@/features/products/model/product-filters';
import { productKeys } from './query-keys';

// Each query function returns the model's types, so TypeScript reports it when the API client's `Product` and the
// model's stop matching (ADR 00005).

async function loadPage(
    request: PageRequest,
    signal: AbortSignal,
): Promise<ListResponse> {
    const { category, sortBy, order, page } = request;
    const { products, total } = await getProductPage(
        {
            category,
            sortBy,
            order,
            skip: (Math.max(1, page) - 1) * PAGE_SIZE,
            limit: PAGE_SIZE,
        },
        signal,
    );
    return { kind: 'page', request, products, total };
}

type ListQuery = {
    queryKey: QueryKey;
    queryFn: (context: { signal: AbortSignal }) => Promise<ListResponse>;
};

/** The full list's query, shared with `usePrefetchProducts` so both use the same key and request. */
export const fullListQuery: ListQuery = {
    queryKey: productKeys.full,
    queryFn: async ({ signal }) => ({
        kind: 'full',
        products: await getProducts(signal),
    }),
};

function listQuery(request: ListRequest): ListQuery {
    switch (request.kind) {
        case 'page':
            return {
                queryKey: productKeys.page(request),
                queryFn: ({ signal }) => loadPage(request, signal),
            };
        case 'search':
            return {
                queryKey: productKeys.search(request.q),
                queryFn: async ({ signal }) => ({
                    kind: 'full',
                    products: await searchProducts(request.q, signal),
                }),
            };
        case 'all':
            return fullListQuery;
    }
}

/**
 * The response for one list request. While the next one loads, the previous server page stays on screen for another
 * server page, or for the full list. It is shown as served, unless it is the current view's own page, which then shows
 * the local change applied (see `buildProductList`). A search never borrows rows from another request, because they
 * would be the wrong rows.
 */
export function useProductsQuery(request: ListRequest) {
    return useQuery<ListResponse>({
        ...listQuery(request),
        // A new function on every render, on purpose: TanStack reuses the placeholder while the function stays the
        // same, which would carry a page's rows into a later search.
        placeholderData: (previous) =>
            previous?.kind === 'page' && request.kind !== 'search'
                ? previous
                : undefined,
    });
}
