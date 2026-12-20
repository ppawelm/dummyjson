import {
    act,
    cleanup,
    fireEvent,
    screen,
    waitFor,
} from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import {
    getAccessToken,
    getUserName,
    setAccessToken,
    setUserName,
} from '@/lib/auth';
import { preloadRoutes } from '@/testing/preload-routes';
import { renderApp } from '@/testing/render-app';
import { routes } from '@/app/router';

beforeAll(() => preloadRoutes(routes), 30_000);

afterEach(() => {
    cleanup();
    setAccessToken(null);
});

test('Sign out clears the session and goes to /login', async () => {
    setAccessToken('t');
    const router = renderApp('/');
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toBe('');
    expect(getAccessToken()).toBeNull();
    expect(sessionStorage.length).toBe(0);
});

test('the header shows who is signed in, and its logo leads to the products', async () => {
    setAccessToken('t');
    setUserName('Emily');
    renderApp('/products/new');
    expect(await screen.findByText('Emily')).toBeTruthy();
    expect(
        screen
            .getByRole('link', { name: 'Product Catalog' })
            .getAttribute('href'),
    ).toBe('/');
});

test('someone signed in before the name was kept sees no name, and can still sign out', async () => {
    setAccessToken('t');
    const router = renderApp('/');
    const button = await screen.findByRole('button', { name: 'Sign out' });
    expect(screen.queryByText('Signed in as')).toBeNull();
    fireEvent.click(button);
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
});

test('signing out forgets the name', async () => {
    setAccessToken('t');
    setUserName('Emily');
    renderApp('/');
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(getUserName()).toBeNull());
});

test('the header follows the session without a navigation', async () => {
    renderApp('/nope');
    await screen.findByRole('heading', { name: 'Page not found' });
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();

    act(() => {
        setAccessToken('t');
        setUserName('Emily');
    });
    expect(screen.getByText('Emily')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeVisible();

    act(() => setAccessToken(null));
    expect(screen.queryByText('Emily')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
});
