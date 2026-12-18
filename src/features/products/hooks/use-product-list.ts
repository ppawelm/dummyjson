import { useMemo } from 'react';
import { useGetProducts } from '@/features/products/api/get-products';
import { chooseListRequest } from '@/features/products/model/list-request';
import type { ProductFilters } from '@/features/products/model/product-filters';
import {
    buildProductList,
    type ProductListPage,
} from '@/features/products/model/product-list';
import { useLocalChanges } from '@/features/products/stores/local-changes-store';

export type ProductList = {
    data?: ProductListPage;
    isPending: boolean;
    /** Loading failed with nothing to show: the full error state. Never true while rows are shown. */
    isError: boolean;
    error: Error | null;
    /** A background refetch failed. The rows from before stay on screen, with a notice. */
    refetchFailed: boolean;
    isPlaceholderData: boolean;
};

/** One page of rows for the filters in the URL, with the session's local changes applied. */
export function useProductList(filters: ProductFilters): ProductList {
    const changes = useLocalChanges();
    const request = chooseListRequest(filters, Object.keys(changes).length > 0);
    const query = useGetProducts(request);
    const response = query.data;
    const data = useMemo(
        () =>
            response === undefined
                ? undefined
                : buildProductList(response, filters, changes),
        [response, filters, changes],
    );
    return {
        data,
        isPending: query.isPending,
        isError: query.isLoadingError,
        error: query.error,
        refetchFailed: query.isRefetchError,
        isPlaceholderData: query.isPlaceholderData,
    };
}
