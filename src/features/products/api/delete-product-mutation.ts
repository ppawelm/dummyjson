import { deleteProduct } from '@/lib/api-client/products/api';
import { useWrite, type Run, type WriteCallbacks } from './write';

/** Sends `DELETE /products/:id`, inside `run`. */
export function useDeleteProductMutation(
    id: number,
    run: Run<void>,
    callbacks: WriteCallbacks<void>,
) {
    return useWrite(() => deleteProduct(id), run, callbacks);
}
