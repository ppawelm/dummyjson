import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { fullListQuery } from './products-query';

/** Loads the full list in the background, so the first local change shows the right rows at once. */
export function usePrefetchProducts(): () => void {
    const client = useQueryClient();
    return useCallback(() => {
        // A failed prefetch is ignored: the list loads it again when it needs it.
        client.query(fullListQuery).catch(() => undefined);
    }, [client]);
}
