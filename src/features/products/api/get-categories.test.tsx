import { focusManager } from '@tanstack/react-query';
import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { setAccessToken } from '@/lib/auth';
import {
    createFakeDummyJson,
    type FakeDummyJson,
} from '@/testing/fake-dummyjson';
import { renderHookWithQuery } from '@/testing/render-with-query';
import { useGetCategories } from './get-categories';
import { categoryKeys } from './query-keys';

let fake: FakeDummyJson;

beforeEach(() => {
    fake = createFakeDummyJson();
    vi.stubGlobal('fetch', fake.fetch);
    setAccessToken('t');
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    focusManager.setFocused(undefined);
});

test('categories are loaded with one request', async () => {
    const { result } = renderHookWithQuery(() => useGetCategories());
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(fake.requests).toEqual(['GET /auth/products/categories']);
    expect(result.current.data).toContainEqual({
        slug: 'home-decoration',
        name: 'Home Decoration',
    });
});

test('categories are still cached 10 minutes after the last user unmounts', async () => {
    const { result, unmount, client } = renderHookWithQuery(() =>
        useGetCategories(),
    );
    await waitFor(() => expect(result.current.data).toBeDefined());

    vi.useFakeTimers();
    unmount();
    vi.advanceTimersByTime(600_000);
    expect(client.getQueryData(categoryKeys.all)).toBeDefined();
});

test('a focus after 1 minute sends no request', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const { result } = renderHookWithQuery(() => useGetCategories());
    await waitFor(() => expect(result.current.data).toBeDefined());

    vi.setSystemTime(start + 60_000);
    act(() => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
    });
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(fake.requests).toHaveLength(1);
});
