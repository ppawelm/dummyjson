import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
    addProduct,
    deleteProduct,
    getProduct,
    getProducts,
    updateProduct,
} from './api';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
});

const respond = (body: unknown) =>
    fetchMock.mockResolvedValue(new Response(JSON.stringify(body)));

const sent = () => {
    const [url, options] = fetchMock.mock.calls[0];
    const body = options?.body;
    return {
        path: String(url).replace('https://api.test', ''),
        method: options?.method ?? 'GET',
        body: typeof body === 'string' ? JSON.parse(body) : undefined,
    };
};

const product = {
    id: 1,
    title: 'Mascara',
    description: 'Black',
    category: 'beauty',
    price: 9.99,
    images: [],
    thumbnail: 'https://x.dev/a.png',
};
const input = {
    title: 'Mascara',
    description: 'Black',
    category: 'beauty',
    price: 9.99,
    images: ['https://x.dev/a.png'],
};

test('getProducts loads the whole list', async () => {
    respond({ products: [product], total: 1, skip: 0, limit: 1 });
    expect(await getProducts()).toEqual([product]);
    expect(sent()).toMatchObject({
        path: '/auth/products?limit=0',
        method: 'GET',
    });
});

test('one invalid product fails the whole list', async () => {
    respond({ products: [product, { ...product, price: undefined }] });
    await expect(getProducts()).rejects.toMatchObject({
        name: 'ApiError',
        status: 200,
    });
});

test('getProduct loads one product', async () => {
    respond(product);
    expect(await getProduct(1)).toEqual(product);
    expect(sent()).toMatchObject({ path: '/auth/products/1', method: 'GET' });
});

test.each([
    ['getProducts', getProducts, { products: [product] }],
    ['getProduct', (signal: AbortSignal) => getProduct(1, signal), product],
])('%s can be cancelled', async (_, load, body) => {
    respond(body);
    const { signal } = new AbortController();
    await load(signal);
    expect(fetchMock.mock.calls[0][1]?.signal).toBe(signal);
});

test('addProduct accepts a response with only some of the fields', async () => {
    respond({ id: 195, title: 'Mascara' });
    expect(await addProduct(input)).toEqual({ id: 195, title: 'Mascara' });
    expect(sent()).toEqual({
        path: '/auth/products/add',
        method: 'POST',
        body: input,
    });
});

test('updateProduct sends only the changes', async () => {
    respond({ id: 1, price: 5 });
    expect(await updateProduct(1, { price: 5 })).toEqual({ id: 1, price: 5 });
    expect(sent()).toEqual({
        path: '/auth/products/1',
        method: 'PATCH',
        body: { price: 5 },
    });
});

test('deleteProduct returns the id', async () => {
    respond({ ...product, isDeleted: true });
    expect(await deleteProduct(1)).toEqual({ id: 1 });
    expect(sent()).toMatchObject({
        path: '/auth/products/1',
        method: 'DELETE',
    });
});
