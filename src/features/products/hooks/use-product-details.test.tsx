import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { productKeys } from '@/features/products/api/query-keys';
import { setAccessToken } from '@/lib/auth';
import {
    finishSaving,
    recordChange,
    resetLocalChanges,
    startSaving,
} from '@/features/products/stores/local-changes-store';
import {
    createFakeDummyJson,
    type FakeDummyJson,
} from '@/testing/fake-dummyjson';
import products from '@/testing/fixtures/products.json';
import { productsWithFacts } from '@/testing/fixtures/products-with-facts';
import { renderHookWithQuery } from '@/testing/render-with-query';
import { useProductDetails } from './use-product-details';
import { server } from '@/testing/server';

let fake: FakeDummyJson;

beforeEach(() => {
    fake = createFakeDummyJson(productsWithFacts);
    server.use(fake.handler);
    setAccessToken('t');
    resetLocalChanges();
});
afterEach(() => {
    cleanup();
});

const settle = () => act(() => new Promise((r) => setTimeout(r, 20)));
const FACTS = {
    rating: 4.19,
    stock: 8,
    shippingInformation: 'Ships in 2 weeks',
    warrantyInformation: '3 year warranty',
    returnPolicy: '90 days return policy',
};
const edited = { ...products[1], title: 'Renamed' };
const editedRow = { ...edited, status: 'edited' };

test('a server product comes with its facts, from one request', async () => {
    const { result } = renderHookWithQuery(() => useProductDetails(2));
    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.product).toBeDefined());
    expect(result.current.product).toEqual(products[1]);
    expect(result.current.facts).toEqual(FACTS);
    expect(result.current).toMatchObject({
        isPending: false,
        notFound: false,
        error: null,
        factsPending: false,
        factsFailed: false,
    });
    expect(result.current.product).not.toHaveProperty('status');
    expect(fake.requests).toEqual(['GET /auth/products/2']);
});

test('an edited product shows at once, and its facts follow after one request', async () => {
    recordChange(2, { kind: 'edited', product: edited });
    const { result } = renderHookWithQuery(() => useProductDetails(2));
    expect(result.current).toMatchObject({
        product: editedRow,
        isPending: false,
        notFound: false,
        error: null,
        factsPending: true,
        factsFailed: false,
    });
    expect(result.current.facts).toBeUndefined();
    await waitFor(() => expect(result.current.factsPending).toBe(false));
    expect(result.current.facts).toEqual(FACTS);
    expect(result.current.product).toEqual(editedRow);
    expect(fake.requests).toEqual(['GET /auth/products/2']);
});

test('an edited product whose facts are cached and fresh sends no request', async () => {
    const first = renderHookWithQuery(() => useProductDetails(2));
    await waitFor(() => expect(first.result.current.facts).toBeDefined());
    first.unmount();
    recordChange(2, { kind: 'edited', product: edited });
    const { result } = renderHookWithQuery(() => useProductDetails(2), {
        client: first.client,
    });
    expect(result.current.product).toEqual(editedRow);
    expect(result.current).toMatchObject({
        factsPending: false,
        factsFailed: false,
        facts: FACTS,
    });
    await settle();
    expect(fake.requests).toEqual(['GET /auth/products/2']);
});

test.each([500, 404])(
    'an edited product whose facts fail with %s keeps the product, and refetch loads the facts',
    async (status) => {
        // A 500 is tried three times, a 404 once.
        for (let i = 0; i < (status === 500 ? 3 : 1); i++) {
            fake.failNext('GET', '/auth/products/2', status);
        }
        recordChange(2, { kind: 'edited', product: edited });
        const { result } = renderHookWithQuery(() => useProductDetails(2));
        await waitFor(() => expect(result.current.factsFailed).toBe(true));
        expect(result.current).toMatchObject({
            product: editedRow,
            isPending: false,
            notFound: false,
            error: null,
            factsPending: false,
        });
        expect(result.current.facts).toBeUndefined();

        const answer = fake.hold('GET', '/auth/products/2');
        act(() => result.current.refetch());
        await waitFor(() => expect(result.current.factsPending).toBe(true));
        expect(result.current.factsFailed).toBe(false);
        act(() => answer());
        await waitFor(() => expect(result.current.facts).toEqual(FACTS));
        expect(result.current).toMatchObject({
            factsPending: false,
            factsFailed: false,
            notFound: false,
            error: null,
        });
    },
);

test('a failed background refetch keeps the facts', async () => {
    recordChange(2, { kind: 'edited', product: edited });
    const { result, client } = renderHookWithQuery(() => useProductDetails(2));
    await waitFor(() => expect(result.current.facts).toBeDefined());
    for (let i = 0; i < 3; i++) {
        fake.failNext('GET', '/auth/products/2', 500);
    }
    const answer = fake.hold('GET', '/auth/products/2');
    act(() => result.current.refetch());
    await waitFor(() => expect(fake.requests).toHaveLength(2));
    expect(result.current).toMatchObject({
        facts: FACTS,
        factsPending: false,
        factsFailed: false,
    });
    act(() => answer());
    await waitFor(() =>
        expect(client.getQueryState(productKeys.detail(2))?.status).toBe(
            'error',
        ),
    );
    expect(result.current).toMatchObject({
        facts: FACTS,
        factsPending: false,
        factsFailed: false,
    });
});

test('an edit that is undone while the facts load shows the product when they arrive', async () => {
    recordChange(2, { kind: 'edited', product: edited });
    const answer = fake.hold('GET', '/auth/products/2');
    const { result } = renderHookWithQuery(() => useProductDetails(2));
    await waitFor(() => expect(fake.requests).toHaveLength(1));
    act(() => recordChange(2, null));
    expect(result.current).toMatchObject({ isPending: true, notFound: false });
    expect(result.current.product).toBeUndefined();
    act(() => answer());
    await waitFor(() => expect(result.current.product).toEqual(products[1]));
    expect(result.current.facts).toEqual(FACTS);
    expect(fake.requests).toEqual(['GET /auth/products/2']);
});

test.each([
    [500, 3],
    [404, 1],
])(
    'an edit that is undone after the facts failed with %s shows the error, and refetch loads the product',
    async (status, tries) => {
        for (let i = 0; i < tries; i++) {
            fake.failNext('GET', '/auth/products/2', status);
        }
        recordChange(2, { kind: 'edited', product: edited });
        const { result } = renderHookWithQuery(() => useProductDetails(2));
        await waitFor(() => expect(result.current.factsFailed).toBe(true));
        act(() => recordChange(2, null));
        expect(result.current.product).toBeUndefined();
        expect(result.current.notFound).toBe(status === 404);
        expect(result.current.error).not.toBeNull();

        act(() => result.current.refetch());
        await waitFor(() =>
            expect(result.current.product).toEqual(products[1]),
        );
        expect(result.current.error).toBeNull();
    },
);

test('a created product has no facts and sends no request', async () => {
    recordChange(-1, { kind: 'created', product: { ...edited, id: -1 } });
    const { result } = renderHookWithQuery(() => useProductDetails(-1));
    expect(result.current).toMatchObject({
        product: { ...edited, id: -1, status: 'new' },
        isPending: false,
        notFound: false,
        error: null,
        factsPending: false,
        factsFailed: false,
    });
    expect(result.current.facts).toBeUndefined();
    act(() => result.current.refetch());
    await settle();
    expect(fake.requests).toEqual([]);
});

test.each([
    ['a deleted product', 1, true],
    ['NaN', Number.NaN, false],
    ['a created id without an entry', -1, false],
])('%s is not found, with no request', async (_, id, deleted) => {
    if (deleted) {
        recordChange(id, { kind: 'deleted' });
    }
    const { result } = renderHookWithQuery(() => useProductDetails(id));
    expect(result.current).toMatchObject({
        isPending: false,
        notFound: true,
        error: null,
        factsPending: false,
        factsFailed: false,
    });
    expect(result.current.product).toBeUndefined();
    act(() => result.current.refetch());
    await settle();
    expect(fake.requests).toEqual([]);
});

test('a product is marked as saving while a write runs, and not after it', async () => {
    recordChange(2, { kind: 'edited', product: edited });
    const { result } = renderHookWithQuery(() => useProductDetails(2));
    expect(result.current.product).not.toHaveProperty('saving');
    act(() => void startSaving(2));
    expect(result.current.product).toEqual({ ...editedRow, saving: true });
    act(() => finishSaving(2));
    expect(result.current.product).toEqual(editedRow);
    await waitFor(() => expect(result.current.facts).toBeDefined());
});

test('an edit that is undone shows the values of the server again, without a status', async () => {
    recordChange(2, { kind: 'edited', product: edited });
    const { result } = renderHookWithQuery(() => useProductDetails(2));
    await waitFor(() => expect(result.current.facts).toBeDefined());
    act(() => recordChange(2, null));
    expect(result.current.product).toEqual(products[1]);
    expect(result.current.product).not.toHaveProperty('status');
    expect(result.current.facts).toEqual(FACTS);
    expect(fake.requests).toEqual(['GET /auth/products/2']);
});
