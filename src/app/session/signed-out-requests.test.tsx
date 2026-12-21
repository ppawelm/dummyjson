import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { http } from 'msw/http';
import { recordChange } from '@/features/products/stores/local-changes-store';
import { reportUnauthorized, setAccessToken } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';
import {
    API_REQUESTS,
    createFakeDummyJson,
    type FakeDummyJson,
} from '@/testing/fake-dummyjson';
import { preloadRoutes } from '@/testing/preload-routes';
import { renderApp } from '@/testing/render-app';
import { server } from '@/testing/server';
import { logOut } from './log-out';
import { routes } from '@/app/router';
import { listenForSessionExpiry } from './session-expiry';

// These tests use the app's own query client, because that's the one `logOut` clears.

let fake: FakeDummyJson;
/** Every request, with the `Authorization` header it was sent with. */
let sent: { request: string; authorization: string | null }[];
let stopListening = () => {};
/** Holds every DELETE until it settles. */
let deleteGate: Promise<void> | undefined;

beforeAll(() => preloadRoutes(routes), 30_000);

beforeEach(() => {
    fake = createFakeDummyJson();
    sent = [];
    deleteGate = undefined;
    // jsdom has no `scrollIntoView`. It stays after the test, because a confirmed delete calls it from a timer.
    Element.prototype.scrollIntoView = vi.fn();
    // Answers nothing, so the fake answers next.
    server.use(
        http.all(API_REQUESTS, async ({ request }) => {
            const { pathname, search } = new URL(request.url);
            sent.push({
                request: `${request.method} ${pathname}${search}`,
                authorization: request.headers.get('Authorization'),
            });
            if (request.method === 'DELETE') {
                await deleteGate;
            }
        }),
        fake.handler,
    );
});
afterEach(() => {
    stopListening();
    logOut();
});

async function openProducts() {
    setAccessToken('first');
    const router = renderApp('/', { client: queryClient });
    stopListening = listenForSessionExpiry(router);
    await screen.findByText('Showing 1–10 of 194 products');
    await screen.findByRole('option', { name: 'Groceries' });
    // With a local change, logging out also changes what the page asks for.
    act(() => recordChange(1, { kind: 'deleted' }));
    await screen.findByText('Showing 1–10 of 193 products');
    sent = [];
    return router;
}

const findLoginPage = () =>
    screen.findByRole('heading', { level: 1, name: 'Sign in' });

test('signing out with the products open sends no request, and the next login loads everything again', async () => {
    const router = await openProducts();

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    await findLoginPage();
    expect(sent).toEqual([]);

    setAccessToken('second');
    await act(() => router.navigate('/'));
    await screen.findByText('Showing 1–10 of 194 products');
    await screen.findByRole('option', { name: 'Groceries' });
    expect(sent).toEqual([
        {
            request:
                'GET /auth/products?limit=10&skip=0&select=title%2Ccategory%2Cprice%2Cthumbnail',
            authorization: 'Bearer second',
        },
        {
            request: 'GET /auth/products/categories',
            authorization: 'Bearer second',
        },
    ]);
});

test('a 401 with the products open sends no request without a token', async () => {
    const router = await openProducts();
    fake.failNext('GET', '/auth/products/search', 401);

    await act(() => router.navigate('/?q=phone'));

    await findLoginPage();
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(sent).toEqual([
        {
            request:
                'GET /auth/products/search?q=phone&limit=0&select=title%2Ccategory%2Cprice%2Cthumbnail',
            authorization: 'Bearer first',
        },
    ]);
});

async function openDeleteDialog() {
    await userEvent.click(
        screen.getByRole('button', { name: 'Delete Red Lipstick' }),
    );
    const dialog = await screen.findByRole('alertdialog');
    return within(dialog).getByRole('button', { name: 'Delete' });
}

test('"Delete" in a dialog that is still open after a 401 sends nothing', async () => {
    await openProducts();
    const confirm = await openDeleteDialog();
    sent = [];

    act(() => {
        reportUnauthorized('first');
        // The login page is still loading.
        confirm.click();
    });

    await findLoginPage();
    expect(sent).toEqual([]);
    expect(toasts()).toEqual([]);
});

const toasts = () =>
    within(screen.getByLabelText('Notifications'))
        .queryAllByRole('heading', { hidden: true })
        .map((title) => title.textContent);

test.each([
    ['succeeds', false, undefined],
    ['fails', false, 500],
    ['succeeds', true, undefined],
    ['fails', true, 500],
])(
    'a delete that %s after signing out shows no toast (signed in again: %s)',
    async (_, signInAgain, status) => {
        const router = await openProducts();
        let answer = () => {};
        deleteGate = new Promise((resolve) => {
            answer = resolve;
        });
        if (status !== undefined) {
            fake.failNext('DELETE', '/auth/products/4', status);
        }
        await userEvent.click(await openDeleteDialog());
        await waitFor(() =>
            expect(sent.at(-1)?.request).toBe('DELETE /auth/products/4'),
        );
        // The rest of the page is hidden from the role tree for a moment after the dialog closes.
        await userEvent.click(
            await screen.findByRole('button', { name: 'Sign out' }),
        );
        await findLoginPage();
        if (signInAgain) {
            setAccessToken('second');
            await act(() => router.navigate('/'));
            await screen.findByText('Showing 1–10 of 194 products');
        }

        const answered = () =>
            fake.requests.filter((r) => r.startsWith('DELETE')).length;
        expect(answered()).toBe(0);
        answer();
        await waitFor(() => expect(answered()).toBe(1));
        await act(() => new Promise((resolve) => setTimeout(resolve, 30)));

        expect(toasts()).toEqual([]);
    },
);
