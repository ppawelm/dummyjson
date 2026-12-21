import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { setAccessToken } from '@/lib/auth';
import {
    addProduct,
    deleteProduct,
    getProduct,
    getProductPage,
    getProducts,
    searchProducts,
    updateProduct,
} from './api';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    setAccessToken('t');
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    setAccessToken(null);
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
const summary = {
    id: 1,
    title: 'Mascara',
    category: 'beauty',
    price: 9.99,
    thumbnail: 'https://x.dev/a.png',
};
const SELECT = 'select=title%2Ccategory%2Cprice%2Cthumbnail';
const input = {
    title: 'Mascara',
    description: 'Black',
    category: 'beauty',
    price: 9.99,
    images: ['https://x.dev/a.png'],
};

test('getProducts loads the whole list', async () => {
    respond({ products: [product], total: 1, skip: 0, limit: 1 });
    expect(await getProducts()).toEqual([summary]);
    expect(sent()).toMatchObject({
        path: `/auth/products?limit=0&${SELECT}`,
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

const facts = {
    rating: 4.19,
    stock: 8,
    shippingInformation: 'Ships in 2 weeks',
    warrantyInformation: '3 year warranty',
    returnPolicy: '90 days return policy',
};

test('getProduct also returns the five facts', async () => {
    respond({ ...product, ...facts, brand: 'Dropped' });
    expect(await getProduct(1)).toEqual({ ...product, ...facts });
});

test('getProduct leaves out a fact that is missing, null or of another type', async () => {
    respond({
        ...product,
        rating: null,
        stock: '8',
        shippingInformation: 5,
        warrantyInformation: ['x'],
    });
    expect(await getProduct(1)).toEqual(product);
});

test('the list and the writes drop the facts', async () => {
    respond({ products: [{ ...product, ...facts }] });
    expect(await getProducts()).toEqual([summary]);
    respond({ id: 1, ...facts });
    expect(await updateProduct(1, { price: 5 })).toEqual({ id: 1 });
});

test.each([
    ['getProducts', getProducts, { products: [product] }],
    ['getProduct', (signal: AbortSignal) => getProduct(1, signal), product],
    [
        'getProductPage',
        (signal: AbortSignal) => getProductPage({ skip: 0, limit: 10 }, signal),
        { products: [product], total: 1 },
    ],
    [
        'searchProducts',
        (signal: AbortSignal) => searchProducts('mascara', signal),
        { products: [product], total: 1 },
    ],
])('%s can be cancelled', async (_, load, body) => {
    respond(body);
    const { signal } = new AbortController();
    await load(signal);
    expect(fetchMock.mock.calls[0][1]?.signal).toBe(signal);
});

test('getProductPage asks for one sorted page', async () => {
    respond({ products: [product], total: 194, skip: 20, limit: 10 });
    expect(
        await getProductPage({
            sortBy: 'price',
            order: 'desc',
            skip: 20,
            limit: 10,
        }),
    ).toEqual({ products: [summary], total: 194 });
    expect(sent().path).toBe(
        `/auth/products?limit=10&skip=20&sortBy=price&order=desc&${SELECT}`,
    );
});

test('getProductPage uses the category route', async () => {
    respond({ products: [], total: 0 });
    await getProductPage({ category: 'home-decoration', skip: 0, limit: 10 });
    expect(sent().path).toBe(
        `/auth/products/category/home-decoration?limit=10&skip=0&${SELECT}`,
    );
});

test.each([1e300, 1_000_001, -1, 2.5])(
    'getProductPage rejects a total of %s',
    async (total) => {
        respond({ products: [], total });
        await expect(
            getProductPage({ skip: 0, limit: 10 }),
        ).rejects.toMatchObject({
            name: 'ApiError',
            status: 200,
        });
    },
);

test('searchProducts loads every result and encodes the text', async () => {
    respond({ products: [product], total: 1 });
    expect(await searchProducts('a&b #1 50%')).toEqual([summary]);
    expect(sent().path).toBe(
        `/auth/products/search?q=a%26b+%231+50%25&limit=0&${SELECT}`,
    );
});

test.each([
    ['getProducts', () => getProducts(), [summary]],
    [
        'getProductPage',
        () => getProductPage({ skip: 0, limit: 10 }),
        { products: [summary], total: 1 },
    ],
    ['searchProducts', () => searchProducts('mascara'), [summary]],
])(
    '%s accepts products with only the selected fields',
    async (_, load, expected) => {
        respond({ products: [summary], total: 1 });
        expect(await load()).toEqual(expected);
    },
);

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
