import { useEffect } from 'react';
import { usePrefetchProducts } from '@/features/products/api/prefetch-products';
import { useUpdateProductMutation } from '@/features/products/api/update-product-mutation';
import type { WriteCallbacks } from '@/features/products/api/write';
import {
    withValues,
    type ProductValues,
} from '@/features/products/model/product';
import { useIsSaving } from '@/features/products/stores/local-changes-store';
import { saveChange } from './save-change';

/**
 * Stores the edit of product `id` from the form's values. A product created this session stays `created` and sends no
 * request. The full list is loaded in the background when the form opens, so the edited product moves at once.
 * `isSaving` is true while any write to this product runs.
 */
export function useUpdateProduct(
    id: number,
    callbacks: WriteCallbacks<ProductValues> = {},
) {
    const prefetch = usePrefetchProducts();
    useEffect(prefetch, [prefetch]);
    const isSaving = useIsSaving(id);
    const mutation = useUpdateProductMutation(
        id,
        (send, values) =>
            saveChange(
                id,
                (current) => ({
                    kind: current?.kind === 'created' ? 'created' : 'edited',
                    product: withValues(id, values),
                }),
                send,
            ),
        callbacks,
    );
    return { ...mutation, isSaving };
}
