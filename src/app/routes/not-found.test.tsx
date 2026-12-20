import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { getAccessToken, setAccessToken, setUserName } from '@/lib/auth';
import { createFakeDummyJson } from '@/testing/fake-dummyjson';
import { listedTitles, signIn } from '@/testing/open-app';
import { preloadRoutes } from '@/testing/preload-routes';
import { renderApp } from '@/testing/render-app';
import { logOut } from '@/app/session/log-out';
import { routes } from '../router';

beforeAll(() => preloadRoutes(routes), 30_000);

beforeEach(() => {
    vi.stubGlobal('fetch', createFakeDummyJson().fetch);
});
afterEach(() => {
    logOut();
    vi.unstubAllGlobals();
});

const findPage = () =>
    screen.findByRole('heading', { level: 1, name: 'Page not found' });
const signOutButton = () => screen.queryByRole('button', { name: 'Sign out' });

test.each(['/nope', '/products/1/nope'])(
    'the unknown address %s shows the 404 page',
    async (address) => {
        const router = renderApp(address);
        expect(await findPage()).toBeVisible();
        expect(screen.getByText('404')).toBeVisible();
        expect(
            screen.getByText(
                'We checked every shelf, but there is nothing at this address.',
            ),
        ).toBeVisible();
        expect(
            screen.getByRole('link', { name: 'Go to products' }),
        ).toHaveAttribute('href', '/');
        expect(screen.getAllByRole('main')).toHaveLength(1);
        expect(router.state.location.pathname).toBe(address);
    },
);

test('signed in, the header shows the name and "Sign out"', async () => {
    setAccessToken('t');
    setUserName('Emily');
    renderApp('/nope');
    await findPage();
    expect(screen.getByText('Emily')).toBeInTheDocument();
    expect(signOutButton()).toBeVisible();
});

test('signed out, the header shows only the logo', async () => {
    renderApp('/nope');
    await findPage();
    expect(
        screen.getByRole('link', { name: 'Product Catalog' }),
    ).toHaveAttribute('href', '/');
    expect(signOutButton()).not.toBeInTheDocument();
});

test('"Sign out" on the 404 page ends the session and opens the login page', async () => {
    setAccessToken('t');
    const router = renderApp('/nope');
    await findPage();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(getAccessToken()).toBeNull();
});

test('"Go to products" leads a signed-out visitor through the login to the list', async () => {
    const user = userEvent.setup();
    const router = renderApp('/nope');
    await findPage();
    await user.click(screen.getByRole('link', { name: 'Go to products' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    await signIn(user);
    await screen.findByText('Showing 1–10 of 194 products');
    expect(router.state.location.pathname).toBe('/');
    expect(listedTitles()).toHaveLength(10);
});

test('a sign-in that finishes on the 404 page brings back the name and "Sign out"', async () => {
    const fake = createFakeDummyJson();
    vi.stubGlobal('fetch', fake.fetch);
    const answerLogin = fake.hold('POST', '/auth/login');
    const user = userEvent.setup();
    const router = renderApp(['/nope', '/login']);
    await signIn(user);
    await act(() => router.navigate(-1));
    await findPage();
    expect(signOutButton()).not.toBeInTheDocument();

    answerLogin();

    await screen.findByText('Showing 1–10 of 194 products');
    expect(signOutButton()).toBeVisible();
    expect(screen.getByText('Signed in as')).toBeInTheDocument();
});
