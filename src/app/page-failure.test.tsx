import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { listedTitles, openApp, toasts } from '@/testing/open-app';
import { renderApp } from '@/testing/render-app';

// Three pages that fail: two crash while they render, and the code of one doesn't load.
function Crash(): never {
    throw new Error('Crashed on purpose');
}
vi.mock('@/app/routes/new-product', () => ({ Component: Crash }));
vi.mock('@/app/routes/login', () => ({ Component: Crash }));
vi.mock('@/app/routes/edit-product', () => {
    throw new Error('Not loaded on purpose');
});

// The first import of a page can take seconds. `preloadRoutes` would stop at the page that doesn't load.
beforeAll(() => import('@/app/routes/products'), 30_000);

beforeEach(() => {
    // React and the router report each failure here. That's right in the app, and noise in this file.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    // jsdom has no `scrollIntoView`. It stays after the test, because a confirmed delete calls it from a timer.
    Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

const errorHeading = () =>
    within(screen.getByRole('alert')).getByRole('heading', {
        level: 1,
        name: 'Something went wrong',
    });

test('a page that crashes keeps the header, the toasts and the changes of this session', async () => {
    const { user, url } = openApp('/');
    await user.click(
        await screen.findByRole('button', { name: 'Delete Red Lipstick' }),
    );
    await user.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
            name: 'Delete',
        }),
    );
    await waitFor(() =>
        expect(toasts()).toEqual([expect.stringContaining('Product deleted')]),
    );

    await user.click(screen.getByRole('link', { name: 'New product' }));

    await waitFor(() => expect(errorHeading()).toBeInTheDocument());
    expect(url()).toBe('/products/new');
    expect(
        screen.getByText(
            'Reloading usually helps, but changes made in this session will be lost.',
        ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeVisible();
    expect(toasts()).toEqual([expect.stringContaining('Product deleted')]);

    await user.click(screen.getByRole('link', { name: 'Product Catalog' }));

    expect(
        await screen.findByText('Showing 1–10 of 193 products'),
    ).toBeInTheDocument();
    expect(listedTitles()).not.toContain('Red Lipstick');
    expect(screen.queryByText('Something went wrong')).toBeNull();
});

test('a page whose code does not load shows the same message under the header', async () => {
    openApp('/products/1/edit');

    await waitFor(() => expect(errorHeading()).toBeInTheDocument());
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeVisible();
});

test('the login page has no header, so its error fills the screen', async () => {
    renderApp('/login');

    await waitFor(() => expect(errorHeading()).toBeInTheDocument());
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.queryByRole('link', { name: 'Product Catalog' })).toBeNull();
});

test('"Reload the page" reloads', async () => {
    const { user } = openApp('/products/new');
    const button = await screen.findByRole('button', {
        name: 'Reload the page',
    });
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });

    await user.click(button);

    expect(reload).toHaveBeenCalledOnce();
});

test('the app says "Loading…" until the code of the first page is there', async () => {
    openApp('/');

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(
        await screen.findByRole('heading', { level: 1, name: 'Products' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Loading…')).toBeNull();
});
