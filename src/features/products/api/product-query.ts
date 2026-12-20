import { skipToken, useQuery } from '@tanstack/react-query';
import { getProduct } from '@/lib/api-client/products/api';
import type { Product } from '@/features/products/model/product';
import type { ProductFacts } from '@/features/products/model/product-facts';
import { productKeys } from './query-keys';

/**
 * One product from DummyJSON, with its facts. `enabled: false` sends no request, for ids the caller already knows
 * locally. It isn't passed on as `enabled`, because that would replace the query client's own rule: no requests after
 * logging out.
 */
export function useProductQuery(id: number, enabled: boolean) {
    return useQuery({
        queryKey: productKeys.detail(id),
        // Typed as the model's product, so a mismatch with the API client's type is reported (ADR 00005).
        queryFn: enabled
            ? ({ signal }): Promise<Product & ProductFacts> =>
                  getProduct(id, signal)
            : skipToken,
    });
}
