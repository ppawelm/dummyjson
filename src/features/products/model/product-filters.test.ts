import { describe, expect, test } from 'vitest';
import products from '@/testing/fixtures/products.json';
import sortOrders from '@/testing/fixtures/sort-orders.json';
import type { Product } from './product';
import {
    filterProducts,
    normalizeSearch,
    pageInfo,
    paginate,
    sortProducts,
    type SortBy,
    type SortOrder,
} from './product-filters';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const make = (id: number, category: string, price: number): Product => ({
    id,
    title: `Product ${id}`,
    description: '',
    category,
    price,
    images: [],
    thumbnail: '',
});

describe('product rules', () => {
    test.each(['title-asc', 'title-desc', 'price-asc', 'price-desc'] as const)(
        '%s matches DummyJSON',
        (key) => {
            const [sortBy, order] = key.split('-') as [SortBy, SortOrder];
            expect(
                sortProducts(products, sortBy, order).map((p) => p.id),
            ).toEqual(sortOrders[key]);
        },
    );

    test('no sort keeps ascending id', () => {
        const shuffled = [make(3, 'a', 1), make(1, 'a', 1), make(2, 'a', 1)];
        expect(sortProducts(shuffled).map((p) => p.id)).toEqual([1, 2, 3]);
    });

    test('search matches the title only, in any letter case', () => {
        const rows = filterProducts(products, { q: '  PHONE ', page: 1 });
        expect(rows.length).toBe(8);
        expect(rows.every((p) => p.title.toLowerCase().includes('phone'))).toBe(
            true,
        );
    });

    test('category and price range apply together, bounds included', () => {
        const items = [
            make(1, 'a', 9),
            make(2, 'a', 10),
            make(3, 'a', 20),
            make(4, 'a', 21),
            make(5, 'b', 15),
        ];
        const rows = filterProducts(items, {
            category: 'a',
            minPrice: 10,
            maxPrice: 20,
            page: 1,
        });
        expect(rows.map((p) => p.id)).toEqual([2, 3]);
    });

    test('a minimum above the maximum gives no rows, not an error', () => {
        const rows = filterProducts([make(1, 'a', 15)], {
            minPrice: 20,
            maxPrice: 10,
            page: 1,
        });
        expect(rows).toEqual([]);
    });

    test('normalizeSearch trims and lower-cases, and spaces alone are no search', () => {
        expect(normalizeSearch('  Phone ')).toBe('phone');
        expect(normalizeSearch('   ')).toBe('');
        expect(normalizeSearch(undefined)).toBe('');
    });

    test('paginate clamps a page past the end to the last page', () => {
        expect(paginate(range(21), 9)).toMatchObject({
            page: 3,
            pageCount: 3,
            total: 21,
            rows: [20],
        });
    });

    test('deleting the only row on the last page lands on the previous page', () => {
        expect(paginate(range(20), 3)).toMatchObject({
            page: 2,
            pageCount: 2,
        });
    });

    test('an empty list is page 1 of 1 with no rows', () => {
        expect(paginate([], 4)).toEqual({
            rows: [],
            total: 0,
            page: 1,
            pageCount: 1,
        });
    });

    test('pageInfo clamps the page and has at least one page', () => {
        expect(pageInfo(21, 9)).toEqual({ page: 3, pageCount: 3 });
        expect(pageInfo(0, 4)).toEqual({ page: 1, pageCount: 1 });
        expect(pageInfo(20, 0)).toEqual({ page: 1, pageCount: 2 });
    });

    test('paginate and pageInfo use the page size they are given', () => {
        expect(paginate(range(45), 2, 20)).toMatchObject({
            page: 2,
            pageCount: 3,
            rows: range(20).map((i) => i + 20),
        });
        expect(pageInfo(45, 9, 50)).toEqual({ page: 1, pageCount: 1 });
    });
});
