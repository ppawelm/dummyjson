import { act, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { expect, test } from 'vitest';
import { toast, Toaster } from '@/components/ui/toast/toast';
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

test('logOut closes an open toast', async () => {
    render(createElement(Toaster));
    act(() => {
        toast.error({ title: 'Product not updated' });
    });
    expect(screen.getAllByText('Product not updated').length).toBeGreaterThan(
        0,
    );
    act(() => logOut());
    await waitFor(() =>
        expect(
            screen.queryByText('Product not updated'),
        ).not.toBeInTheDocument(),
    );
});
