import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import { setAccessToken } from '@/lib/auth';
import { createFakeDummyJson } from '@/testing/fake-dummyjson';
import { preloadRoutes } from '@/testing/preload-routes';
import { renderApp } from '@/testing/render-app';
import { logOut } from '@/app/session/log-out';
import { routes } from '@/app/router';
import { server } from '@/testing/server';

beforeAll(() => preloadRoutes(routes), 30_000);

beforeEach(() => {
    server.use(createFakeDummyJson().handler);
});
afterEach(() => {
    logOut();
});

const tabSays = (title: string) =>
    waitFor(() => expect(document.title).toBe(title));

test('the tab of the login page says "Sign in"', async () => {
    renderApp('/login');
    await tabSays('Sign in · Product Catalog');
});

test.each([
    ['/nope', 'Page not found · Product Catalog'],
    ['/', 'Products · Product Catalog'],
    ['/products/new', 'New product · Product Catalog'],
    ['/products/1/edit', 'Edit product · Product Catalog'],
    // No product has this address, and the page says so.
    ['/products/abc/edit', 'Edit product · Product Catalog'],
    ['/products/1', 'Essence Mascara Lash Princess · Product Catalog'],
    ['/products/abc', 'Product details · Product Catalog'],
])('the tab of %s says "%s"', async (address, title) => {
    setAccessToken('t');
    renderApp(address);
    await tabSays(title);
});

test('the title changes with each page, also with Back', async () => {
    setAccessToken('t');
    const router = renderApp('/nope');
    await tabSays('Page not found · Product Catalog');
    await userEvent.click(screen.getByRole('link', { name: 'Go to products' }));
    await tabSays('Products · Product Catalog');
    await act(() => router.navigate(-1));
    await tabSays('Page not found · Product Catalog');
    expect(document.head.querySelectorAll('title')).toHaveLength(1);
});
