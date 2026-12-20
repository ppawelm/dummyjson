import { waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { createMemoryRouter } from 'react-router';
import * as z from 'zod';
import {
    getLocalChange,
    recordChange,
} from '@/features/products/stores/local-changes-store';
import { request } from '@/lib/api-client/request';
import { getAccessToken, reportUnauthorized, setAccessToken } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';
import { preloadRoutes } from '@/testing/preload-routes';
import { routes } from '@/app/router';
import { listenForSessionExpiry } from './session-expiry';

beforeAll(() => preloadRoutes(routes), 30_000);

let router: ReturnType<typeof createMemoryRouter>;
let stop: () => void;

beforeEach(async () => {
    setAccessToken('abc');
    router = createMemoryRouter(routes, { initialEntries: ['/?q=a&page=2'] });
    stop = listenForSessionExpiry(router);
    await waitFor(() => expect(router.state.initialized).toBe(true));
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
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(returnTo()).toBe('/?q=a&page=2');
    expect(
        new URLSearchParams(router.state.location.search).get('reason'),
    ).toBe('expired');
});

test('several 401s at once log out once', async () => {
    const navigate = vi.spyOn(router, 'navigate');
    reportUnauthorized('abc');
    reportUnauthorized('abc');
    reportUnauthorized('abc');
    expect(navigate).toHaveBeenCalledOnce();
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(returnTo()).toBe('/?q=a&page=2');
});

test('two requests rejected together log out once', async () => {
    const fetchMock = vi.fn<typeof fetch>(
        async () =>
            new Response('{"message":"Invalid/Expired Token!"}', {
                status: 401,
            }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const navigate = vi.spyOn(router, 'navigate');
    const schema = z.object({});
    const results = await Promise.allSettled([
        request('/auth/products', schema),
        request('/auth/products/categories', schema),
    ]);
    vi.unstubAllGlobals();
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(navigate).toHaveBeenCalledOnce();
    expect(getAccessToken()).toBeNull();
});
