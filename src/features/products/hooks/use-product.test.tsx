import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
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
import { useProduct } from './use-product';
import { server } from '@/testing/server';

let fake: FakeDummyJson;

beforeEach(() => {
    fake = createFakeDummyJson();
    server.use(fake.handler);
    setAccessToken('t');
    resetLocalChanges();
});
afterEach(() => {
    cleanup();
});

const settle = () => act(() => new Promise((r) => setTimeout(r, 20)));

test('a server product loads by id', async () => {
    const { result } = renderHookWithQuery(() => useProduct(2));
    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.product).toBeDefined());
    expect(result.current.product).toEqual(products[1]);
    expect(result.current).toMatchObject({ isPending: false, notFound: false });
    expect(fake.requests).toEqual(['GET /auth/products/2']);
});

test('an edited product comes from the store with no request', async () => {
    const edited = { ...products[0], title: 'Renamed' };
    recordChange(1, { kind: 'edited', product: edited });
    const { result } = renderHookWithQuery(() => useProduct(1));
    expect(result.current).toMatchObject({
        product: edited,
        isPending: false,
        notFound: false,
        error: null,
    });
    act(() => result.current.refetch());
    await settle();
    expect(fake.requests).toEqual([]);
});

test('a deleted product is not found, with no request', async () => {
    recordChange(1, { kind: 'deleted' });
    const { result } = renderHookWithQuery(() => useProduct(1));
    expect(result.current).toMatchObject({
        isPending: false,
        notFound: true,
        error: null,
    });
    expect(result.current.product).toBeUndefined();
    act(() => result.current.refetch());
    await settle();
    expect(fake.requests).toEqual([]);
});

test('a created id that is not in the store (after a refresh) is not found, with no request', async () => {
    const { result } = renderHookWithQuery(() => useProduct(-1));
    expect(result.current).toMatchObject({
        isPending: false,
        notFound: true,
        error: null,
    });
    expect(result.current.product).toBeUndefined();
    act(() => result.current.refetch());
    await settle();
    expect(fake.requests).toEqual([]);
});

test('a 404 is not found', async () => {
    const { result } = renderHookWithQuery(() => useProduct(195));
    await waitFor(() => expect(result.current.notFound).toBe(true));
    expect(result.current).toMatchObject({
        product: undefined,
        isPending: false,
    });
    expect(fake.requests).toEqual(['GET /auth/products/195']);
});

test('after a failure, refetch loads the product again', async () => {
    for (let i = 0; i < 3; i++) {
        fake.failNext('GET', '/auth/products/2', 503);
    }
    const { result } = renderHookWithQuery(() => useProduct(2));
    await waitFor(() => expect(result.current.error).not.toBeNull());
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.product).toEqual(products[1]));
});
