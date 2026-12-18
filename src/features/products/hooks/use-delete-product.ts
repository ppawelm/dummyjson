import { useDeleteProductMutation } from '@/features/products/api/delete-product-mutation';
import type { WriteCallbacks } from '@/features/products/api/write';
import { useIsSaving } from '@/features/products/stores/local-changes-store';
import { saveChange } from './save-change';

/**
 * Deletes product `id`. Deleting a product created this session removes it from the store and sends no request.
 * `isSaving` is true while any write to this product runs.
 */
export function useDeleteProduct(
    id: number,
    callbacks: WriteCallbacks<void> = {},
) {
    const isSaving = useIsSaving(id);
    const mutation = useDeleteProductMutation(
        id,
        (send) =>
            saveChange(
                id,
                (current) =>
                    current?.kind === 'created' ? null : { kind: 'deleted' },
                send,
            ),
        callbacks,
    );
    return { ...mutation, isSaving };
}
