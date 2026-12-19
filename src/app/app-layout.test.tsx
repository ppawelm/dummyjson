import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { getAccessToken, setAccessToken } from '@/lib/auth';
import { preloadRoutes } from '@/testing/preload-routes';
import { renderApp } from '@/testing/render-app';
import { routes } from './router';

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
