import { deleteProduct } from '@/lib/api-client/products/api';
import { useWrite, type Run, type WriteCallbacks } from './write';

/** Sends `DELETE /products/:id`, inside `run`. */
export function useDeleteProductMutation(
    run: Run<number>,
    callbacks: WriteCallbacks<number>,
) {
    return useWrite((id: number) => deleteProduct(id), run, callbacks);
}
