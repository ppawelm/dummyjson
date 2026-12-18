import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { setAccessToken } from '@/lib/auth';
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
import { useGetProduct } from './get-product';

let fake: FakeDummyJson;

beforeEach(() => {
    fake = createFakeDummyJson();
    vi.stubGlobal('fetch', fake.fetch);
    setAccessToken('t');
    resetLocalChanges();
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const settle = () => act(() => new Promise((r) => setTimeout(r, 20)));

test('a server product loads by id', async () => {
    const { result } = renderHookWithQuery(() => useGetProduct(2));
    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.product).toBeDefined());
    expect(result.current.product).toEqual(products[1]);
    expect(result.current).toMatchObject({ isPending: false, notFound: false });
    expect(fake.requests).toEqual(['GET /auth/products/2']);
});

test('an edited product comes from the store with no request', async () => {
    const edited = { ...products[0], title: 'Renamed' };
    recordChange(1, { kind: 'edited', product: edited });
    const { result } = renderHookWithQuery(() => useGetProduct(1));
    expect(result.current).toEqual({
        product: edited,
        isPending: false,
        notFound: false,
        error: null,
    });
    await settle();
    expect(fake.requests).toEqual([]);
});

test('a deleted product is not found, with no request', async () => {
    recordChange(1, { kind: 'deleted' });
    const { result } = renderHookWithQuery(() => useGetProduct(1));
    expect(result.current).toEqual({
        product: undefined,
        isPending: false,
        notFound: true,
        error: null,
    });
    await settle();
    expect(fake.requests).toEqual([]);
});

test('a created id that is not in the store (after a refresh) is not found, with no request', async () => {
    const { result } = renderHookWithQuery(() => useGetProduct(-1));
    expect(result.current).toEqual({
        product: undefined,
        isPending: false,
        notFound: true,
        error: null,
    });
    await settle();
    expect(fake.requests).toEqual([]);
});

test('a 404 is not found', async () => {
    const { result } = renderHookWithQuery(() => useGetProduct(195));
    await waitFor(() => expect(result.current.notFound).toBe(true));
    expect(result.current).toMatchObject({
        product: undefined,
        isPending: false,
    });
    expect(fake.requests).toEqual(['GET /auth/products/195']);
});
