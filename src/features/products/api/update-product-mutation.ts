import { updateProduct } from '@/lib/api-client/products/api';
import type { ProductUpdate } from '@/features/products/model/product';
import { useWrite, type Run, type WriteCallbacks } from './write';

/** Sends `PATCH /products/:id` with the form's values, inside `run`. */
export function useUpdateProductMutation(
    run: Run<ProductUpdate>,
    callbacks: WriteCallbacks<ProductUpdate>,
) {
    return useWrite(
        ({ id, values }: ProductUpdate) => updateProduct(id, values),
        run,
        callbacks,
    );
}
