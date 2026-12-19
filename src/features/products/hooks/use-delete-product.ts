import { useDeleteProductMutation } from '@/features/products/api/delete-product-mutation';
import { usePrefetchProducts } from '@/features/products/api/prefetch-products';
import type { WriteCallbacks } from '@/features/products/api/write';
import {
    getSessionId,
    useSavingIds,
} from '@/features/products/stores/local-changes-store';
import { saveChange } from './save-change';

/**
 * Deletes a product by id. Deleting a product created this session removes it from the store and sends no request.
 * `isSaving(id)` is true while any write to that product runs.
 *
 * `prefetch()` loads the full list in the background, so the list is right at once after a delete. Call it when the
 * confirmation opens. The form hooks do it on mount, but the list page always mounts this one.
 */
export function useDeleteProduct(callbacks: WriteCallbacks<number> = {}) {
    const prefetch = usePrefetchProducts();
    const saving = useSavingIds();
    const mutation = useDeleteProductMutation(
        (send, id) =>
            saveChange(
                id,
                (current) =>
                    current?.kind === 'created' ? null : { kind: 'deleted' },
                send,
            ),
        { ...callbacks, getSessionId },
    );
    return {
        ...mutation,
        prefetch,
        isSaving: (id: number) => saving[id] === true,
    };
}
