import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import {
    addProduct,
    deleteProduct,
    updateProduct,
} from '@/lib/api-client/products/api';
import type { LocalChange } from '@/features/products/model/local-changes';
import {
    withValues,
    type ProductValues,
} from '@/features/products/model/product';
import {
    finishSaving,
    getLocalChange,
    getSessionId,
    recordChange,
    startSaving,
    takeCreatedId,
} from '@/features/products/stores/local-changes-store';

/**
 * Called when a write settles, with the values it was given, so a failure can offer "Try again" with what was typed.
 * They're set on the mutation itself, not on `mutate()`, so they still run after the form has unmounted.
 */
export type WriteCallbacks<V> = {
    onSuccess?: (variables: V) => void;
    onError?: (error: Error, variables: V) => void;
};

export type ProductUpdate = { id: number; values: ProductValues };

/**
 * Records the change at once, then sends the request. A failure restores only this product's previous entry, so
 * another product's write that succeeded meanwhile is kept. A product created this session exists only in the store,
 * so editing or deleting it sends no request. DummyJSON's response is ignored: it saves nothing.
 */
const ALREADY_SAVING = 'This product is already being saved.';

async function saveChange(
    id: number,
    toChange: (current: LocalChange | undefined) => LocalChange | null,
    send: () => Promise<unknown>,
): Promise<void> {
    if (!startSaving(id)) {
        throw new Error(ALREADY_SAVING);
    }
    const session = getSessionId();
    // After a log-out the store belongs to a new session, which this write must not touch.
    const sameSession = () => getSessionId() === session;
    try {
        const current = getLocalChange(id);
        const previous = recordChange(id, toChange(current));
        if (current?.kind === 'created') {
            return;
        }
        try {
            await send();
        } catch (error) {
            if (sameSession()) {
                recordChange(id, previous ?? null);
            }
            throw error;
        }
    } finally {
        // Also when recording the change throws, so the product is never left locked.
        if (sameSession()) {
            finishSaving(id);
        }
    }
}

function useWrite<V>(
    write: (variables: V) => Promise<void>,
    { onSuccess, onError }: WriteCallbacks<V>,
) {
    return useMutation({
        mutationFn: write,
        onSuccess: (_data, variables) => onSuccess?.(variables),
        onError: (error, variables) => onError?.(error, variables),
    });
}

/**
 * Every create takes a new id, so the per-product lock can't catch a double click. While one create from this form is
 * in flight, another is refused. The ref is set synchronously, because `isPending` updates too late for a call in the
 * same tick.
 */
export function useCreateProduct(options: WriteCallbacks<ProductValues> = {}) {
    const creating = useRef(false);
    return useWrite(async (values: ProductValues) => {
        if (creating.current) {
            throw new Error(ALREADY_SAVING);
        }
        creating.current = true;
        try {
            const id = takeCreatedId();
            await saveChange(
                id,
                () => ({ kind: 'created', product: withValues(id, values) }),
                () => addProduct(values),
            );
        } finally {
            creating.current = false;
        }
    }, options);
}

export const useUpdateProduct = (options: WriteCallbacks<ProductUpdate> = {}) =>
    useWrite(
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

export const useDeleteProduct = (options: WriteCallbacks<number> = {}) =>
    useWrite(
        (id: number) =>
            saveChange(
                id,
                (current) =>
                    current?.kind === 'created' ? null : { kind: 'deleted' },
                () => deleteProduct(id),
            ),
        options,
    );
