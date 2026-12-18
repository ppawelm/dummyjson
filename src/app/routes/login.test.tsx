import { QueryClientProvider } from '@tanstack/react-query';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { setAccessToken } from '@/lib/auth';
import { createQueryClient } from '@/lib/query-client';
import { routes } from '../router';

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

async function logInFrom(url: string) {
    const router = createMemoryRouter(routes, { initialEntries: [url] });
    render(
        <QueryClientProvider client={createQueryClient()}>
            <RouterProvider router={router} />
        </QueryClientProvider>,
    );
    // Lazy pages can take over a second to load while the whole suite runs.
    fireEvent.change(
        await screen.findByLabelText('Username', {}, { timeout: 5000 }),
        { target: { value: 'emilys' } },
    );
    fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'emilyspass' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    return router;
}

test('logging in returns to from', async () => {
    const router = await logInFrom('/login?from=%2Fproducts%2Fnew');
    await waitFor(
        () => expect(router.state.location.pathname).toBe('/products/new'),
        { timeout: 5000 },
    );
}, 10_000);

test('logging in with an unsafe from goes to /', async () => {
    const router = await logInFrom('/login?from=%2F%2Fevil.example');
    await waitFor(() => expect(router.state.location.pathname).toBe('/'), {
        timeout: 5000,
    });
}, 10_000);
