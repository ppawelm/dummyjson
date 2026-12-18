import { deleteProduct } from '@/lib/api-client/products/api';
import { saveChange, useWrite, type WriteCallbacks } from './save-change';

/** Deleting a product created this session removes it from the store and sends no request. */
export function useDeleteProduct(options: WriteCallbacks<number> = {}) {
    return useWrite(
        (id: number) =>
            saveChange(
                id,
                (current) =>
                    current?.kind === 'created' ? null : { kind: 'deleted' },
                () => deleteProduct(id),
            ),
        options,
    );
}
