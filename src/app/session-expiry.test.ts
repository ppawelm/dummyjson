import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createMemoryRouter } from 'react-router';
import {
    getLocalChange,
    recordChange,
} from '@/features/products/stores/local-changes-store';
import { getAccessToken, reportUnauthorized, setAccessToken } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';
import { routes } from './router';
import { listenForSessionExpiry } from './session-expiry';

let router: ReturnType<typeof createMemoryRouter>;
let stop: () => void;

beforeEach(async () => {
    setAccessToken('abc');
    router = createMemoryRouter(routes, { initialEntries: ['/?q=a&page=2'] });
    stop = listenForSessionExpiry(router);
    await waitFor(() => expect(router.state.initialized).toBe(true), {
        timeout: 5000,
    });
});
afterEach(() => {
    stop();
    router.dispose();
    setAccessToken(null);
});

const returnTo = () =>
    new URLSearchParams(router.state.location.search).get('from');

test('a 401 logs out and goes to /login with the page to return to', async () => {
    queryClient.setQueryData(['products', 'all'], []);
    recordChange(1, { kind: 'deleted' });
    reportUnauthorized('abc');
    expect(getAccessToken()).toBeNull();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(getLocalChange(1)).toBeUndefined();
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'), {
        timeout: 5000,
    });
    expect(returnTo()).toBe('/?q=a&page=2');
});

test('several 401s at once log out once', async () => {
    const navigate = vi.spyOn(router, 'navigate');
    reportUnauthorized('abc');
    reportUnauthorized('abc');
    reportUnauthorized('abc');
    expect(navigate).toHaveBeenCalledOnce();
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'), {
        timeout: 5000,
    });
    expect(returnTo()).toBe('/?q=a&page=2');
});
