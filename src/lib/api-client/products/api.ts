import { request } from '../request';
import {
    deleteResultSchema,
    productListSchema,
    productSchema,
    productWriteResultSchema,
    type ProductInput,
} from './schemas';

// Plain `/products` ignores the token. Only the `/auth` routes check it.
const PRODUCTS = '/auth/products';

/** Loads every product, because filters and page counts have to cover the whole list. */
export async function getProducts(signal?: AbortSignal) {
    const list = await request(`${PRODUCTS}?limit=0`, productListSchema, {
        signal,
    });
    return list.products;
}

export const getProduct = (id: number, signal?: AbortSignal) =>
    request(`${PRODUCTS}/${id}`, productSchema, { signal });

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
