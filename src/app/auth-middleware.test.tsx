import { cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { setAccessToken } from '@/lib/auth';
import { preloadRoutes } from '@/testing/preload-routes';
import { renderApp } from '@/testing/render-app';
import { routes } from './router';

beforeAll(() => preloadRoutes(routes), 30_000);

afterEach(() => {
    cleanup();
    setAccessToken(null);
});

/** Opens `url` in a memory router with the app's routes, and waits until the navigation has finished. */
async function open(url: string) {
    const router = renderApp(url);
    await waitFor(() => {
        expect(router.state.initialized).toBe(true);
        expect(router.state.navigation.state).toBe('idle');
    });
    return router.state.location;
}

test('a visitor without a token is sent to /login with the page to return to', async () => {
    const location = await open('/products/new?x=1');
    expect(location.pathname).toBe('/login');
    expect(new URLSearchParams(location.search).get('from')).toBe(
        '/products/new?x=1',
    );
});

test('a logged-in user reaches a private page', async () => {
    setAccessToken('t');
    expect((await open('/products/new')).pathname).toBe('/products/new');
});

test('a logged-in user on /login goes to from', async () => {
    setAccessToken('t');
    expect((await open('/login?from=%2Fproducts%2F1')).pathname).toBe(
        '/products/1',
    );
});

test('a logged-in user on /login with an unsafe from goes to /', async () => {
    setAccessToken('t');
    expect((await open('/login?from=%2F%2Fevil.example')).pathname).toBe('/');
});

test('/login without a token shows the login page', async () => {
    expect((await open('/login')).pathname).toBe('/login');
});

test('an unknown path without a token shows the 404 page', async () => {
    expect((await open('/nope')).pathname).toBe('/nope');
});
