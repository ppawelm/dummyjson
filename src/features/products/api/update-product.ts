import { updateProduct } from '@/lib/api-client/products/api';
import {
    withValues,
    type ProductValues,
} from '@/features/products/model/product';
import { saveChange, useWrite, type WriteCallbacks } from './save-change';

export type ProductUpdate = { id: number; values: ProductValues };

/** Stores the edit from the form's values. A product created this session stays `created` and sends no request. */
export function useUpdateProduct(options: WriteCallbacks<ProductUpdate> = {}) {
    return useWrite(
        ({ id, values }: ProductUpdate) =>
            saveChange(
                id,
                (current) => ({
                    kind: current?.kind === 'created' ? 'created' : 'edited',
                    product: withValues(id, values),
                }),
                () => updateProduct(id, values),
            ),
        options,
    );
}
