import { request } from '../request';
import {
    deleteResultSchema,
    productListSchema,
    productPageSchema,
    productSummarySchema,
    productWithFactsSchema,
    productWriteResultSchema,
    type ProductInput,
} from './schemas';

// Plain `/products` ignores the token. Only the `/auth` routes check it.
const PRODUCTS = '/auth/products';

// The list asks only for the fields it shows (ADR 00018). DummyJSON always sends `id`, so it isn't selected.
const LIST_FIELDS = Object.keys(productSummarySchema.shape)
    .filter((key) => key !== 'id')
    .join(',');

export type PageParams = {
    category?: string;
    sortBy?: 'title' | 'price';
    order?: 'asc' | 'desc';
    skip: number;
    limit: number;
};

/** Loads every product, because filters and page counts have to cover the whole list. */
export async function getProducts(signal?: AbortSignal) {
    const query = new URLSearchParams({ limit: '0', select: LIST_FIELDS });
    const list = await request(`${PRODUCTS}?${query}`, productListSchema, {
        signal,
    });
    return list.products;
}

/** Loads one server page, optionally of one category and sorted. */
export function getProductPage(params: PageParams, signal?: AbortSignal) {
    const query = new URLSearchParams({
        limit: String(params.limit),
        skip: String(params.skip),
    });
    if (params.sortBy) {
        query.set('sortBy', params.sortBy);
    }
    if (params.order) {
        query.set('order', params.order);
    }
    query.set('select', LIST_FIELDS);
    const base = params.category
        ? `${PRODUCTS}/category/${encodeURIComponent(params.category)}`
        : PRODUCTS;
    return request(`${base}?${query}`, productPageSchema, { signal });
}

/** Loads every product whose text matches `q`. The caller filters by title. */
export async function searchProducts(q: string, signal?: AbortSignal) {
    const query = new URLSearchParams({ q, limit: '0', select: LIST_FIELDS });
    const page = await request(
        `${PRODUCTS}/search?${query}`,
        productPageSchema,
        {
            signal,
        },
    );
    return page.products;
}

export const getProduct = (id: number, signal?: AbortSignal) =>
    request(`${PRODUCTS}/${id}`, productWithFactsSchema, { signal });

export const addProduct = (product: ProductInput) =>
    request(`${PRODUCTS}/add`, productWriteResultSchema, {
        method: 'POST',
        body: JSON.stringify(product),
    });

export const updateProduct = (id: number, changes: Partial<ProductInput>) =>
    request(`${PRODUCTS}/${id}`, productWriteResultSchema, {
        method: 'PATCH',
        body: JSON.stringify(changes),
    });

export const deleteProduct = (id: number) =>
    request(`${PRODUCTS}/${id}`, deleteResultSchema, { method: 'DELETE' });
