import { addProduct } from '@/lib/api-client/products/api';
import type { ProductValues } from '@/features/products/model/product';
import { useWrite, type Run, type WriteCallbacks } from './write';

/** Sends `POST /products/add` with the form's values, inside `run`. */
export function useAddProductMutation(
    run: Run<ProductValues>,
    callbacks: WriteCallbacks<ProductValues>,
) {
    return useWrite<ProductValues>(addProduct, run, callbacks);
}
