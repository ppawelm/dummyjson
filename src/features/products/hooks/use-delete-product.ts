import { useDeleteProductMutation } from '@/features/products/api/delete-product-mutation';
import type { WriteCallbacks } from '@/features/products/api/write';
import { useSavingIds } from '@/features/products/stores/local-changes-store';
import { saveChange } from './save-change';

/**
 * Deletes a product by id. Deleting a product created this session removes it from the store and sends no request.
 * `isSaving(id)` is true while any write to that product runs.
 */
export function useDeleteProduct(callbacks: WriteCallbacks<number> = {}) {
    const saving = useSavingIds();
    const mutation = useDeleteProductMutation(
        (send, id) =>
            saveChange(
                id,
                (current) =>
                    current?.kind === 'created' ? null : { kind: 'deleted' },
                send,
            ),
        callbacks,
    );
    return { ...mutation, isSaving: (id: number) => saving[id] === true };
}
