import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/lib/api-error';
import { getProduct } from '@/lib/api-client/products/api';
import type { Product } from '@/features/products/model/product';
import { useLocalChange } from '@/features/products/stores/local-changes-store';
import { productKeys } from './query-keys';

export type ProductResult = {
    product?: Product;
    isPending: boolean;
    notFound: boolean;
    error: Error | null;
};

/**
 * One product, from the local changes store when it has an entry, otherwise from DummyJSON. A created id that isn't in
 * the store, for example after a page refresh, is not found without a request.
 */
export function useGetProduct(id: number): ProductResult {
    const change = useLocalChange(id);
    const isServerId = Number.isInteger(id) && id > 0;
    const query = useQuery({
        queryKey: productKeys.detail(id),
        // Typed as the model's product, so a mismatch with the API client's type is reported (ADR 00005).
        queryFn: ({ signal }): Promise<Product> => getProduct(id, signal),
        enabled: change === undefined && isServerId,
    });

    if (change?.kind === 'created' || change?.kind === 'edited') {
        return {
            product: change.product,
            isPending: false,
            notFound: false,
            error: null,
        };
    }
    if (change?.kind === 'deleted' || !isServerId) {
        return { isPending: false, notFound: true, error: null };
    }
    return {
        product: query.data,
        isPending: query.isPending,
        notFound: query.error instanceof ApiError && query.error.status === 404,
        error: query.error,
    };
}
