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
import { productKeys } from './query-keys';

// Each query function returns the model's types, so TypeScript reports it when the API client's `Product` and the
// model's stop matching (ADR 00005).

async function loadPage(
    request: PageRequest,
    signal: AbortSignal,
): Promise<ListResponse> {
    const { category, sortBy, order, page, pageSize } = request;
    const { products, total } = await getProductPage(
        {
            category,
            sortBy,
            order,
            skip: (Math.max(1, page) - 1) * pageSize,
            limit: pageSize,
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
 * The response for one list request. While the next one loads, the previous response stays on screen for another
 * server page or for the full list: a server page, or the full list, but never a search's matches. A previous server
 * page is shown as served, unless it is the current view's own page, which then shows the local change applied. A
 * previous full list is filtered and sorted for the new view (see `buildProductList`). A search never borrows rows from
 * another request, because they would be the wrong rows.
 */
export function useProductsQuery(request: ListRequest) {
    return useQuery<ListResponse>({
        ...listQuery(request),
        // React Compiler keeps this function while `request` stays the same, and makes a new one when it changes. That
        // matters: TanStack reuses the placeholder while the function stays the same, which would carry a page's rows
        // into a later search.
        placeholderData: (previous, previousQuery) =>
            request.kind !== 'search' && previousQuery?.queryKey[1] !== 'search'
                ? previous
                : undefined,
    });
}
