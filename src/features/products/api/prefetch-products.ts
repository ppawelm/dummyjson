import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { fullListOptions } from './get-products';

/** Loads the full list in the background, so the first local change shows the right rows at once. */
export function usePrefetchProducts(): () => void {
    const client = useQueryClient();
    return useCallback(() => {
        // A failed prefetch is ignored: the list loads it again when it needs it.
        client.query(fullListOptions).catch(() => undefined);
    }, [client]);
}
