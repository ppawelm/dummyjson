import { useMemo } from 'react';
import { useProductsQuery } from '@/features/products/api/products-query';
import { chooseListRequest } from '@/features/products/model/list-request';
import type { ProductFilters } from '@/features/products/model/product-filters';
import {
    buildProductList,
    type ProductListPage,
} from '@/features/products/model/product-list';
import {
    useLocalChanges,
    useSavingIds,
} from '@/features/products/stores/local-changes-store';

export type ProductListResult = {
    data?: ProductListPage;
    isPending: boolean;
    /** Loading failed with nothing to show: the full error state. Never true while rows are shown. */
    isError: boolean;
    error: Error | null;
    /** A background refetch failed. The rows from before stay on screen, with a notice. */
    refetchFailed: boolean;
    isPlaceholderData: boolean;
    /** Loads the list again, for a "Try again" button on the error state. */
    refetch: () => void;
};

/** One page of rows for the filters in the URL, with the session's local changes applied. */
export function useProducts(filters: ProductFilters): ProductListResult {
    const changes = useLocalChanges();
    const saving = useSavingIds();
    const request = chooseListRequest(filters, Object.keys(changes).length > 0);
    const query = useProductsQuery(request);
    const response = query.data;
    const data = useMemo(
        () =>
            response === undefined
                ? undefined
                : buildProductList(response, filters, changes),
        [response, filters, changes],
    );
    const rows = data?.rows;
    // Only the rows being saved get a new object, so the others keep theirs between renders.
    const markedData = useMemo(
        () =>
            data &&
            rows &&
            (Object.keys(saving).length === 0
                ? data
                : {
                      ...data,
                      rows: rows.map((row) =>
                          saving[row.id] === true
                              ? { ...row, saving: true as const }
                              : row,
                      ),
                  }),
        [data, rows, saving],
    );
    return {
        data: markedData,
        isPending: query.isPending,
        isError: query.isLoadingError,
        error: query.error,
        refetchFailed: query.isRefetchError,
        isPlaceholderData: query.isPlaceholderData,
        refetch: () => void query.refetch(),
    };
}
