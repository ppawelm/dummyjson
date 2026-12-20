import {
    act,
    cleanup,
    fireEvent,
    screen,
    waitFor,
} from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { getUserName, setAccessToken, setUserName } from '@/lib/auth';
import { preloadRoutes } from '@/testing/preload-routes';
import { renderApp } from '@/testing/render-app';
import { routes } from '../router';

beforeAll(() => preloadRoutes(routes), 30_000);

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue(
        new Response(
            JSON.stringify({
                accessToken: 'abc',
                firstName: 'Emily',
                lastName: 'Johnson',
            }),
        ),
    );
});
afterEach(() => {
    cleanup();
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    setAccessToken(null);
});

async function logInFrom(url: string, state?: unknown) {
    const router = renderApp('/login');
    await act(() => router.navigate(url, { replace: true, state }));
    fireEvent.change(await screen.findByLabelText('Username'), {
        target: { value: 'emilys' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'emilyspass' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    return router;
}

test('logging in returns to from', async () => {
    const router = await logInFrom('/login?from=%2Fproducts%2Fnew');
    await waitFor(() =>
        expect(router.state.location.pathname).toBe('/products/new'),
    );
    expect(getUserName()).toBe('Emily');
});

test('logging in passes the state on, such as what was typed in a form', async () => {
    const state = { from: '/?q=a', values: { title: 'Typed' } };
    const router = await logInFrom(
        '/login?from=%2Fproducts%2Fnew&reason=expired',
        state,
    );
    await waitFor(() =>
        expect(router.state.location.pathname).toBe('/products/new'),
    );
    expect(router.state.location.state).toEqual(state);
});

test('logging in without a state passes nothing on', async () => {
    const router = await logInFrom('/login?from=%2Fproducts%2Fnew');
    await waitFor(() =>
        expect(router.state.location.pathname).toBe('/products/new'),
    );
    expect(router.state.location.state).toBeNull();
});

test('a new login replaces an older name', async () => {
    setUserName('Michael');
    const router = await logInFrom('/login');
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(getUserName()).toBe('Emily');
});

test('logging in with an unsafe from goes to /', async () => {
    const router = await logInFrom('/login?from=%2F%2Fevil.example');
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
});

const expiredNotice = /Your session expired/;

test('an expired session is explained on the login page', async () => {
    renderApp('/login?from=%2F&reason=expired');
    const notice = await screen.findByText(expiredNotice);
    expect(notice.closest('[role="status"]')).not.toBeNull();
    expect(notice.textContent).toBe(
        'Your session expired. Sign in again. Changes made in this session were lost.',
    );
});

test('the page names the app and what to do', async () => {
    renderApp('/login');
    expect(
        await screen.findByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeTruthy();
    expect(screen.getByText('Product Catalog')).toBeTruthy();
    expect(
        screen.getByText('Use the demo account to look around.'),
    ).toBeTruthy();
});

test('a plain visit to the login page has no notice', async () => {
    renderApp('/login');
    await screen.findByLabelText('Username');
    expect(screen.queryByText(expiredNotice)).toBeNull();
});
