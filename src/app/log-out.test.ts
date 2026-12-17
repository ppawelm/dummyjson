import { expect, test } from 'vitest';
import { getAccessToken, setAccessToken } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';
import {
    getLocalChange,
    recordChange,
} from '@/features/products/stores/local-changes-store';
import { logOut } from './log-out';

test('logOut clears the token, the query cache and the local changes', () => {
    setAccessToken('t');
    queryClient.setQueryData(['products', 'all'], []);
    recordChange(1, { kind: 'deleted' });
    logOut();
    expect(getAccessToken()).toBeNull();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(getLocalChange(1)).toBeUndefined();
});
