import { ApiError } from '@/lib/api-error';
import { useProductQuery } from '@/features/products/api/product-query';
import type { Product } from '@/features/products/model/product';
import type { ProductFacts } from '@/features/products/model/product-facts';
import { isServerProductId } from '@/features/products/model/product-id';
import { useLocalChange } from '@/features/products/stores/local-changes-store';

export type ProductResult<P extends Product = Product> = {
    product?: P;
    isPending: boolean;
    notFound: boolean;
    error: Error | null;
    /** Loads the product again, for a "Try again" button on the error state. */
    refetch: () => void;
};

// The query is skipped for a product the store answers. TanStack's `refetch` would log an error then, and put the query
// in an error state.
export const noRequest = () => undefined;

export const isNotFound = (error: Error | null) =>
    error instanceof ApiError && error.status === 404;

/**
 * One product, from the local changes store when it has an entry, otherwise from DummyJSON. A created id that isn't in
 * the store, for example after a page refresh, is not found without a request.
 */
export function useProduct(id: number): ProductResult<Product & ProductFacts> {
    const change = useLocalChange(id);
    const isServerId = isServerProductId(id);
    const query = useProductQuery(id, change === undefined && isServerId);

    if (change?.kind === 'created' || change?.kind === 'edited') {
        return {
            product: change.product,
            isPending: false,
            notFound: false,
            error: null,
            refetch: noRequest,
        };
    }
    if (change?.kind === 'deleted' || !isServerId) {
        return {
            isPending: false,
            notFound: true,
            error: null,
            refetch: noRequest,
        };
    }
    return {
        product: query.data,
        isPending: query.isPending,
        notFound: isNotFound(query.error),
        error: query.error,
        refetch: () => void query.refetch(),
    };
}
