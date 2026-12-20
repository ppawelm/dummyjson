import { useMemo } from 'react';
import { useProductQuery } from '@/features/products/api/product-query';
import type { Product, ProductRow } from '@/features/products/model/product';
import type { ProductFacts } from '@/features/products/model/product-facts';
import { isServerProductId } from '@/features/products/model/product-id';
import {
    useLocalChange,
    useSavingIds,
} from '@/features/products/stores/local-changes-store';
import { isNotFound, noRequest, type ProductResult } from './use-product';

export type ProductDetailsResult = ProductResult<ProductRow> & {
    /** Missing while they load, after a failure, and for a created product. */
    facts?: ProductFacts;
    factsPending: boolean;
    /** There are no facts to show. A failed refetch that leaves cached facts doesn't count. */
    factsFailed: boolean;
};

/** Splits the answer for one product into the product's own fields and its facts. */
function splitFacts({
    rating,
    stock,
    shippingInformation,
    warrantyInformation,
    returnPolicy,
    ...product
}: Product & ProductFacts): { product: Product; facts: ProductFacts } {
    return {
        product,
        facts: {
            rating,
            stock,
            shippingInformation,
            warrantyInformation,
            returnPolicy,
        },
    };
}

/**
 * One product for the details page: the local changes win over DummyJSON, as in `useProduct`, but an edited product
 * still loads its facts, with the same request and cache entry as `useProduct`. A created, deleted or invalid id sends
 * no request.
 */
export function useProductDetails(id: number): ProductDetailsResult {
    const change = useLocalChange(id);
    const saving = useSavingIds()[id] === true;
    const isServerId = isServerProductId(id);
    const loadsFacts =
        isServerId && (change === undefined || change.kind === 'edited');
    const query = useProductQuery(id, loadsFacts);
    const split = useMemo(
        () => (query.data === undefined ? undefined : splitFacts(query.data)),
        [query.data],
    );

    const withSaving = <P extends ProductRow>(product: P): P =>
        saving ? { ...product, saving: true as const } : product;

    if (change?.kind === 'created') {
        return {
            product: withSaving({ ...change.product, status: 'new' }),
            isPending: false,
            notFound: false,
            error: null,
            factsPending: false,
            factsFailed: false,
            refetch: noRequest,
        };
    }
    if (change?.kind === 'edited') {
        const noFacts = split === undefined;
        const fetching = query.isFetching;
        return {
            product: withSaving({ ...change.product, status: 'edited' }),
            isPending: false,
            notFound: false,
            error: null,
            facts: split?.facts,
            factsPending: noFacts && (query.isPending || fetching),
            factsFailed: noFacts && query.isError && !fetching,
            refetch: () => void query.refetch(),
        };
    }
    if (change?.kind === 'deleted' || !isServerId) {
        return {
            isPending: false,
            notFound: true,
            error: null,
            factsPending: false,
            factsFailed: false,
            refetch: noRequest,
        };
    }
    return {
        product: split === undefined ? undefined : withSaving(split.product),
        facts: split?.facts,
        isPending: query.isPending,
        notFound: isNotFound(query.error),
        error: query.error,
        factsPending: false,
        factsFailed: false,
        refetch: () => void query.refetch(),
    };
}
