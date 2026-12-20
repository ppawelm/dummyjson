import { cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { setAccessToken } from '@/lib/auth';
import { preloadRoutes } from '@/testing/preload-routes';
import { renderApp } from '@/testing/render-app';
import { routes } from '@/app/router';

beforeAll(() => preloadRoutes(routes), 30_000);

afterEach(() => {
    cleanup();
    setAccessToken(null);
});

/** Opens the app with `entries` as its history, and waits until the navigation has finished. */
async function openRouter(entries: string | string[]) {
    const router = renderApp(entries);
    await settled(router);
    return router;
}

async function settled(router: ReturnType<typeof renderApp>) {
    await waitFor(() => {
        expect(router.state.initialized).toBe(true);
        expect(router.state.navigation.state).toBe('idle');
    });
}

const open = async (url: string) => (await openRouter(url)).state.location;

async function goBack(router: ReturnType<typeof renderApp>) {
    await router.navigate(-1);
    await settled(router);
    return router.state.location.pathname;
}

test('a visitor without a token is sent to /login with the page to return to', async () => {
    const location = await open('/products/new?x=1');
    expect(location.pathname).toBe('/login');
    expect(new URLSearchParams(location.search).get('from')).toBe(
        '/products/new?x=1',
    );
});

test.each(['/', '/products/new', '/products/1', '/products/1/edit'])(
    '%s needs a login',
    async (address) => {
        const location = await open(address);
        expect(location.pathname).toBe('/login');
        expect(new URLSearchParams(location.search).get('from')).toBe(address);
    },
);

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

test('Back from the login redirect returns to the page before it', async () => {
    const router = await openRouter(['/elsewhere', '/products/new']);
    expect(router.state.location.pathname).toBe('/login');
    expect(await goBack(router)).toBe('/elsewhere');
});

test('Back from the redirect away from /login returns to the page before it', async () => {
    setAccessToken('t');
    const router = await openRouter(['/elsewhere', '/login']);
    expect(router.state.location.pathname).toBe('/');
    expect(await goBack(router)).toBe('/elsewhere');
});
