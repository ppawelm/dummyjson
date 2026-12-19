import { useEffect } from 'react';
import { usePrefetchProducts } from '@/features/products/api/prefetch-products';
import { useUpdateProductMutation } from '@/features/products/api/update-product-mutation';
import type { WriteCallbacks } from '@/features/products/api/write';
import {
    withValues,
    type ProductUpdate,
} from '@/features/products/model/product';
import {
    getSessionId,
    useSavingIds,
} from '@/features/products/stores/local-changes-store';
import { saveChange } from './save-change';

/**
 * Stores an edit from the form's values. A product created this session stays `created` and sends no request. The
 * full list is loaded in the background when the form opens, so the edited product moves at once. `isSaving(id)` is
 * true while any write to that product runs.
 *
 * The id travels with each write, not with the hook, so callbacks that run after a re-render still get the product
 * that was written.
 */
export function useUpdateProduct(
    callbacks: WriteCallbacks<ProductUpdate> = {},
) {
    const prefetch = usePrefetchProducts();
    useEffect(prefetch, [prefetch]);
    const saving = useSavingIds();
    const mutation = useUpdateProductMutation(
        (send, { id, values }) =>
            saveChange(
                id,
                (current) => ({
                    kind: current?.kind === 'created' ? 'created' : 'edited',
                    product: withValues(id, values),
                }),
                send,
            ),
        { ...callbacks, getSessionId },
    );
    return { ...mutation, isSaving: (id: number) => saving[id] === true };
}
