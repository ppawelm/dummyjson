import { useRef } from 'react';
import { addProduct } from '@/lib/api-client/products/api';
import {
    withValues,
    type ProductValues,
} from '@/features/products/model/product';
import { takeCreatedId } from '@/features/products/stores/local-changes-store';
import {
    ALREADY_SAVING,
    saveChange,
    useWrite,
    type WriteCallbacks,
} from './save-change';

/**
 * Every create takes a new id, so the per-product lock can't catch a double click. While one create from this form is
 * in flight, another is refused. The ref is set synchronously, because `isPending` updates too late for a call in the
 * same tick.
 */
export function useCreateProduct(options: WriteCallbacks<ProductValues> = {}) {
    const creating = useRef(false);
    return useWrite(async (values: ProductValues) => {
        if (creating.current) {
            throw new Error(ALREADY_SAVING);
        }
        creating.current = true;
        try {
            const id = takeCreatedId();
            await saveChange(
                id,
                () => ({ kind: 'created', product: withValues(id, values) }),
                () => addProduct(values),
            );
        } finally {
            creating.current = false;
        }
    }, options);
}
