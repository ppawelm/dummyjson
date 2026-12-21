import { useEffect, useRef } from 'react';
import { useAddProductMutation } from '@/features/products/api/add-product-mutation';
import { usePrefetchProducts } from '@/features/products/api/prefetch-products';
import type { WriteCallbacks } from '@/features/products/api/write';
import {
    withValues,
    type ProductValues,
} from '@/features/products/model/product';
import {
    getSessionId,
    takeCreatedId,
} from '@/features/products/stores/local-changes-store';
import { AlreadySavingError, saveChange } from './save-change';

/**
 * Creates a product from the form's values. The full list is loaded in the background when the form opens, so the new
 * product shows in the right place at once.
 *
 * Every create takes a new id, so the per-product lock can't catch a double click. While one create from this form is
 * in flight, another is refused. The ref is set synchronously, because `isPending` updates too late for a call in the
 * same tick.
 */
export function useCreateProduct(
    callbacks: WriteCallbacks<ProductValues> = {},
) {
    const prefetch = usePrefetchProducts();
    useEffect(prefetch, [prefetch]);
    const creating = useRef(false);
    return useAddProductMutation(
        async (send, values) => {
            if (creating.current) {
                throw new AlreadySavingError();
            }
            creating.current = true;
            try {
                const id = takeCreatedId();
                await saveChange(
                    id,
                    () => ({
                        kind: 'created',
                        product: withValues(id, values),
                    }),
                    send,
                );
            } finally {
                creating.current = false;
            }
        },
        { ...callbacks, getSessionId },
    );
}
