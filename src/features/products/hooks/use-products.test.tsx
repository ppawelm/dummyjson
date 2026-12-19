import { focusManager, type QueryClient } from '@tanstack/react-query';
import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { setAccessToken } from '@/lib/auth';
import { usePrefetchProducts } from '@/features/products/api/prefetch-products';
import { productKeys } from '@/features/products/api/query-keys';
import type { ProductFilters } from '@/features/products/model/product-filters';
import {
    recordChange,
    resetLocalChanges,
} from '@/features/products/stores/local-changes-store';
import {
    createFakeDummyJson,
    type FakeDummyJson,
} from '@/testing/fake-dummyjson';
import products from '@/testing/fixtures/products.json';
import { renderHookWithQuery } from '@/testing/render-with-query';
import { useProducts } from './use-products';

let fake: FakeDummyJson;

beforeEach(() => {
    fake = createFakeDummyJson();
    vi.stubGlobal('fetch', fake.fetch);
    setAccessToken('t');
    resetLocalChanges();
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    focusManager.setFocused(undefined);
});

const renderList = (
    filters: Partial<ProductFilters> = {},
    client?: QueryClient,
) =>
    renderHookWithQuery((f: ProductFilters) => useProducts(f), {
        client,
        initialProps: { page: 1, ...filters },
    });

const focusWindow = () =>
    act(() => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
    });

// Lets queued fetches and renders run, so a test can check that nothing was sent.
const settle = () => act(() => new Promise((r) => setTimeout(r, 20)));

const titleMatches = (q: string) =>
    products.filter((p) => p.title.toLowerCase().includes(q));

test('the default view asks DummyJSON for one page', async () => {
    const { result } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(fake.requests).toEqual(['GET /auth/products?limit=10&skip=0']);
    expect(result.current.data).toMatchObject({
        total: 194,
        page: 1,
        pageCount: 20,
    });
    expect(result.current.data?.rows.map((p) => p.id)).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
});

test("a category view asks for that category's page", async () => {
    const { result } = renderList({
        category: 'beauty',
        sortBy: 'price',
        order: 'desc',
    });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(fake.requests).toEqual([
        'GET /auth/products/category/beauty?limit=10&skip=0&sortBy=price&order=desc',
    ]);
    const beauty = products.filter((p) => p.category === 'beauty');
    expect(result.current.data?.total).toBe(beauty.length);
    expect(
        result.current.data?.rows.every((p) => p.category === 'beauty'),
    ).toBe(true);
});

test('a title search loads every result and counts only title matches', async () => {
    // DummyJSON also returns description matches, so the count below proves the client filter.
    const descriptionOnly = products.filter(
        (p) =>
            p.description.toLowerCase().includes('phone') &&
            !p.title.toLowerCase().includes('phone'),
    );
    expect(descriptionOnly.length).toBeGreaterThan(0);

    const { result } = renderList({ q: 'phone' });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(fake.requests).toEqual([
        'GET /auth/products/search?q=phone&limit=0',
    ]);
    expect(result.current.data?.total).toBe(8);
    expect(
        result.current.data?.rows.every((p) =>
            p.title.toLowerCase().includes('phone'),
        ),
    ).toBe(true);
});

test('Phone and phone share one request', async () => {
    const { result, rerender } = renderList({ q: 'phone' });
    await waitFor(() => expect(result.current.data).toBeDefined());
    rerender({ page: 1, q: ' Phone ' });
    await settle();
    expect(fake.requests).toHaveLength(1);
    expect(result.current.data?.total).toBe(8);
});

test('changing the price range on a search sends no request', async () => {
    const { result, rerender } = renderList({ q: 'phone' });
    await waitFor(() => expect(result.current.data).toBeDefined());
    rerender({ page: 1, q: 'phone', minPrice: 500 });
    await settle();
    expect(fake.requests).toHaveLength(1);
    const expected = titleMatches('phone').filter((p) => p.price >= 500);
    expect(expected.length).toBeLessThan(8);
    expect(result.current.data?.total).toBe(expected.length);
});

test('a price range loads the full list once', async () => {
    const { result, rerender } = renderList({ minPrice: 10, maxPrice: 20 });
    await waitFor(() => expect(result.current.data).toBeDefined());
    rerender({ page: 1, minPrice: 10, maxPrice: 50 });
    await settle();
    expect(fake.requests).toEqual(['GET /auth/products?limit=0']);
    expect(result.current.data?.total).toBe(
        products.filter((p) => p.price >= 10 && p.price <= 50).length,
    );
});

test('no request within 10 s for the same key, one on the next focus after that', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const { result } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());

    vi.setSystemTime(start + 9_000);
    focusWindow();
    await settle();
    expect(fake.requests).toHaveLength(1);

    vi.setSystemTime(start + 11_000);
    focusWindow();
    expect(result.current.data?.rows).toHaveLength(10);
    await waitFor(() => expect(fake.requests).toHaveLength(2));
    expect(result.current.data?.rows).toHaveLength(10);
});

test('an unused entry is removed after 5 minutes', async () => {
    const { result, unmount, client } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());
    const key = productKeys.page({ kind: 'page', page: 1, pageSize: 10 });

    vi.useFakeTimers();
    unmount();
    vi.advanceTimersByTime(299_999);
    expect(client.getQueryData(key)).toBeDefined();
    vi.advanceTimersByTime(2);
    expect(client.getQueryData(key)).toBeUndefined();
});

test('a failed background refetch keeps the rows', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const { result } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());

    for (let i = 0; i < 3; i++) {
        fake.failNext('GET', '/auth/products', 503);
    }
    vi.setSystemTime(start + 11_000);
    focusWindow();
    await waitFor(() => expect(result.current.refetchFailed).toBe(true));
    expect(fake.requests).toHaveLength(4);
    expect(result.current.data?.rows).toHaveLength(10);
    expect(result.current.isError).toBe(false);
});

test('with nothing cached, a failure is the error state', async () => {
    for (let i = 0; i < 3; i++) {
        fake.failNext('GET', '/auth/products', 503);
    }
    const { result } = renderList();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(fake.requests).toHaveLength(3);
    expect(result.current.data).toBeUndefined();
    expect(result.current.refetchFailed).toBe(false);
    expect(result.current.error).toBeInstanceOf(ApiError);
});

test('a page past the end is clamped', async () => {
    const { result } = renderList({ page: 99 });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data?.pageCount).toBe(20);
    expect(result.current.data?.page).toBe(20);
});

test('requests carry the Bearer token to /auth routes', async () => {
    setAccessToken(null);
    const withoutToken = renderList();
    await waitFor(() => expect(withoutToken.result.current.isError).toBe(true));
    expect(withoutToken.result.current.error).toMatchObject({ status: 401 });

    setAccessToken('t');
    const { result } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data?.total).toBe(194);
});

test('after a local change the full list is used, and the current page shows the change meanwhile', async () => {
    const { result } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());

    act(() => {
        recordChange(1, { kind: 'deleted' });
    });
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data?.rows.map((p) => p.id)).toEqual([
        2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(result.current.data?.total).toBe(193);

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(fake.requests).toEqual([
        'GET /auth/products?limit=10&skip=0',
        'GET /auth/products?limit=0',
    ]);
    expect(result.current.data?.rows.map((p) => p.id)).toEqual([
        2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(result.current.data?.total).toBe(193);
});

test("a search doesn't show another view's rows while it loads", async () => {
    const { result, rerender } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());
    rerender({ page: 1, q: 'phone' });
    expect(result.current).toMatchObject({
        data: undefined,
        isPending: true,
        isPlaceholderData: false,
    });
    await waitFor(() => expect(result.current.data?.total).toBe(8));
});

test('while a category page loads, the previous rows and total stay as they were', async () => {
    const { result, rerender } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());
    const before = result.current.data;

    rerender({ page: 1, category: 'furniture' });
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data).toEqual(before);

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(
        result.current.data?.rows.every((p) => p.category === 'furniture'),
    ).toBe(true);
});

test('while the full list loads for a price range, the previous rows and total stay as they were', async () => {
    const { result, rerender } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());
    const before = result.current.data;

    rerender({ page: 1, minPrice: 500 });
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data).toEqual(before);

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data?.total).toBe(
        products.filter((p) => p.price >= 500).length,
    );
});

test('if the full list fails after a local change, the list shows the error state', async () => {
    const { result } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());

    for (let i = 0; i < 3; i++) {
        fake.failNext('GET', '/auth/products?limit=0', 503);
    }
    act(() => {
        recordChange(1, { kind: 'deleted' });
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
    expect(result.current.isPlaceholderData).toBe(false);
});

test('usePrefetchProducts loads the full list once, and a list view that needs it then sends no request', async () => {
    const prefetch = renderHookWithQuery(() => usePrefetchProducts());
    act(() => prefetch.result.current());
    await waitFor(() => expect(fake.requests).toHaveLength(1));
    act(() => prefetch.result.current());
    await settle();
    expect(fake.requests).toEqual(['GET /auth/products?limit=0']);

    const { result } = renderList({ minPrice: 10 }, prefetch.client);
    expect(result.current.isPending).toBe(false);
    expect(result.current.data?.total).toBe(
        products.filter((p) => p.price >= 10).length,
    );
    await settle();
    expect(fake.requests).toHaveLength(1);
});

test('after the error state, refetch loads the list again', async () => {
    for (let i = 0; i < 3; i++) {
        fake.failNext('GET', '/auth/products', 503);
    }
    const { result } = renderList();
    await waitFor(() => expect(result.current.isError).toBe(true));
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.data?.rows).toHaveLength(10));
    expect(result.current.isError).toBe(false);
});

test('a page size of 20 asks for 20 rows and has its own cache entry', async () => {
    const { result } = renderList({ pageSize: 20, page: 2 });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(fake.requests).toEqual(['GET /auth/products?limit=20&skip=20']);
    expect(result.current.data).toMatchObject({ page: 2, pageCount: 10 });
    expect(result.current.data?.rows).toHaveLength(20);
});

test('the default page size and a page size of 10 share one cache entry', async () => {
    const { result, rerender } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());
    rerender({ page: 1, pageSize: 10 });
    await settle();
    expect(fake.requests).toHaveLength(1);
    expect(result.current.isPlaceholderData).toBe(false);
});

test('while a page with another size loads, the previous rows keep their own page count', async () => {
    const { result, rerender } = renderList();
    await waitFor(() => expect(result.current.data).toBeDefined());
    const before = result.current.data;

    rerender({ page: 1, pageSize: 50 });
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data).toEqual(before);
    expect(result.current.data?.pageCount).toBe(20);

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data?.pageCount).toBe(4);
});

test('removing a price limit keeps rows on screen', async () => {
    const { result, rerender } = renderList({
        category: 'groceries',
        maxPrice: 5,
    });
    await waitFor(() => expect(result.current.data).toBeDefined());

    rerender({ page: 1, category: 'groceries' });
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data).toBeDefined();
    expect(
        result.current.data?.rows.every((p) => p.category === 'groceries'),
    ).toBe(true);
    // The full list, filtered for the new view: the price limit is gone from the rows at once.
    expect(result.current.data?.total).toBe(
        products.filter((p) => p.category === 'groceries').length,
    );

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data?.total).toBe(
        products.filter((p) => p.category === 'groceries').length,
    );
});

test("clearing a search doesn't borrow the search's rows", async () => {
    const { result, rerender } = renderList({ q: 'phone' });
    await waitFor(() => expect(result.current.data).toBeDefined());
    rerender({ page: 1 });
    expect(result.current).toMatchObject({
        data: undefined,
        isPending: true,
        isPlaceholderData: false,
    });
    await waitFor(() => expect(result.current.data?.total).toBe(194));
});
