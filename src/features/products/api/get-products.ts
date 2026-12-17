import {
    queryOptions,
    useQuery,
    useQueryClient,
    type QueryKey,
} from '@tanstack/react-query';
import { useCallback } from 'react';
import {
    getProductPage,
    getProducts,
    searchProducts,
} from '@/lib/api-client/products/api';
import type {
    ListRequest,
    PageRequest,
} from '@/features/products/model/list-request';
import { PAGE_SIZE } from '@/features/products/model/product-filters';
import type { ListResponse } from '@/features/products/model/product-list';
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

async function loadSearch(
    q: string,
    signal: AbortSignal,
): Promise<ListResponse> {
    return { kind: 'full', products: await searchProducts(q, signal) };
}

async function loadAll(signal: AbortSignal): Promise<ListResponse> {
    return { kind: 'full', products: await getProducts(signal) };
}

const fullListOptions = queryOptions({
    queryKey: productKeys.full(),
    queryFn: ({ signal }) => loadAll(signal),
});

type ListQuery = {
    queryKey: QueryKey;
    queryFn: (context: { signal: AbortSignal }) => Promise<ListResponse>;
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
                queryFn: ({ signal }) => loadSearch(request.q, signal),
            };
        case 'all':
            return {
                queryKey: fullListOptions.queryKey,
                queryFn: ({ signal }) => loadAll(signal),
            };
    }
}

/**
 * The response for one list request. While the next one loads, the previous server page stays on screen for another
 * server page, or for the full list. It is shown as served, unless it is the current view's own page, which then shows
 * the local change applied (see `buildProductList`). A search never borrows rows from another request, because they
 * would be the wrong rows.
 */
export function useListQuery(request: ListRequest) {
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

/** Loads the full list in the background, so the first local change shows the right rows at once. */
export function usePrefetchFullList(): () => void {
    const client = useQueryClient();
    return useCallback(() => {
        void client.prefetchQuery(fullListOptions);
    }, [client]);
}
