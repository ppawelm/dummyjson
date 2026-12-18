import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { getAccessToken, setAccessToken } from '@/lib/auth';
import { routes } from './router';

afterEach(() => {
    cleanup();
    setAccessToken(null);
});

test('Log out clears the session and goes to /login', async () => {
    setAccessToken('t');
    const router = createMemoryRouter(routes, { initialEntries: ['/'] });
    render(<RouterProvider router={router} />);
    // Lazy pages can take over a second to load while the whole suite runs.
    fireEvent.click(
        await screen.findByRole(
            'button',
            { name: 'Log out' },
            { timeout: 5000 },
        ),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'), {
        timeout: 5000,
    });
    expect(router.state.location.search).toBe('');
    expect(getAccessToken()).toBeNull();
    expect(sessionStorage.length).toBe(0);
}, 10_000);
