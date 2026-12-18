import { updateProduct } from '@/lib/api-client/products/api';
import type { ProductValues } from '@/features/products/model/product';
import { useWrite, type Run, type WriteCallbacks } from './write';

/** Sends `PATCH /products/:id` with the form's values, inside `run`. */
export function useUpdateProductMutation(
    id: number,
    run: Run<ProductValues>,
    callbacks: WriteCallbacks<ProductValues>,
) {
    return useWrite(
        (values: ProductValues) => updateProduct(id, values),
        run,
        callbacks,
    );
}
