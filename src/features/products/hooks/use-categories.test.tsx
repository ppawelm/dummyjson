import { focusManager } from '@tanstack/react-query';
import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { setAccessToken } from '@/lib/auth';
import {
    createFakeDummyJson,
    type FakeDummyJson,
} from '@/testing/fake-dummyjson';
import { renderHookWithQuery } from '@/testing/render-with-query';
import { useCategories } from './use-categories';
import { categoryKeys } from '@/features/products/api/query-keys';
import { server } from '@/testing/server';

let fake: FakeDummyJson;

beforeEach(() => {
    fake = createFakeDummyJson();
    server.use(fake.handler);
    setAccessToken('t');
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    focusManager.setFocused(undefined);
});

test('categories are loaded with one request', async () => {
    const { result } = renderHookWithQuery(() => useCategories());
    await waitFor(() => expect(result.current.categories).toBeDefined());
    expect(fake.requests).toEqual(['GET /auth/products/categories']);
    expect(result.current.categories).toContainEqual({
        slug: 'home-decoration',
        name: 'Home Decoration',
    });
});

test('categories are still cached 10 minutes after the last user unmounts', async () => {
    const { result, unmount, client } = renderHookWithQuery(() =>
        useCategories(),
    );
    await waitFor(() => expect(result.current.categories).toBeDefined());

    vi.useFakeTimers();
    unmount();
    vi.advanceTimersByTime(600_000);
    expect(client.getQueryData(categoryKeys.all)).toBeDefined();
});

test('a focus after 1 minute sends no request', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const { result } = renderHookWithQuery(() => useCategories());
    await waitFor(() => expect(result.current.categories).toBeDefined());

    vi.setSystemTime(start + 60_000);
    act(() => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
    });
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(fake.requests).toHaveLength(1);
});

test('after a failure, refetch loads the categories again', async () => {
    for (let i = 0; i < 3; i++) {
        fake.failNext('GET', '/auth/products/categories', 503);
    }
    const { result } = renderHookWithQuery(() => useCategories());
    await waitFor(() => expect(result.current.error).not.toBeNull());
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.categories).toBeDefined());
});

test('categoryName gives the slug until the names are loaded', async () => {
    const { result } = renderHookWithQuery(() => useCategories());
    expect(result.current.categoryName('home-decoration')).toBe(
        'home-decoration',
    );
    await waitFor(() => expect(result.current.categories).toBeDefined());
    expect(result.current.categoryName('home-decoration')).toBe(
        'Home Decoration',
    );
    expect(result.current.categoryName('unknown')).toBe('unknown');
});
