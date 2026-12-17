import { describe, expect, test } from 'vitest';
import type { LocalChanges } from './local-changes';
import { buildProductList } from './product-list';
import type { Product } from './product';

const make = (id: number, category: string, price = id): Product => ({
    id,
    title: `Product ${id}`,
    description: '',
    category,
    price,
    images: [],
    thumbnail: '',
});

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('buildProductList', () => {
    test('a page response with no changes passes rows and total through', () => {
        const products = range(10).map((id) => make(id, 'beauty'));
        expect(
            buildProductList(
                { kind: 'page', products, total: 25 },
                { page: 1 },
                {},
            ),
        ).toEqual({ rows: products, total: 25, page: 1, pageCount: 3 });
    });

    test('a full response is changed, filtered, sorted and paginated', () => {
        const products = range(15).map((id) => make(id, 'beauty', id));
        const changes: LocalChanges = {
            1: { kind: 'deleted' },
            [-1]: { kind: 'created', product: make(-1, 'beauty', 100) },
        };
        const result = buildProductList(
            { kind: 'full', products },
            { page: 2, sortBy: 'price', order: 'desc' },
            changes,
        );
        // 14 remaining + 1 created = 15, sorted by price descending.
        expect(result.total).toBe(15);
        expect(result.pageCount).toBe(2);
        expect(result.page).toBe(2);
        expect(result.rows.map((p) => p.id)).toEqual([6, 5, 4, 3, 2]);
    });

    test('editing a product so it leaves the category removes it from the list', () => {
        const products = [
            make(1, 'beauty'),
            make(2, 'beauty'),
            make(3, 'furniture'),
        ];
        const filters = { page: 1, category: 'beauty' };
        const before = buildProductList(
            { kind: 'full', products },
            filters,
            {},
        );
        const after = buildProductList({ kind: 'full', products }, filters, {
            2: { kind: 'edited', product: make(2, 'furniture') },
        });
        expect(before.total).toBe(2);
        expect(after.total).toBe(1);
        expect(after.rows.map((p) => p.id)).toEqual([1]);
    });

    test('an edit that newly matches the category appears and raises the total', () => {
        const products = [
            make(1, 'furniture'),
            make(2, 'beauty'),
            make(3, 'beauty'),
        ];
        const filters = { page: 1, category: 'furniture' };
        const before = buildProductList(
            { kind: 'full', products },
            filters,
            {},
        );
        const after = buildProductList({ kind: 'full', products }, filters, {
            2: { kind: 'edited', product: make(2, 'furniture') },
        });
        expect(before.total).toBe(1);
        expect(after.total).toBe(2);
        expect(after.rows.map((p) => p.id)).toEqual([1, 2]);
    });

    test('an edit whose title newly matches the search appears in search results', () => {
        // The response stands for /search results that did not contain product 2.
        const products = [{ ...make(1, 'beauty'), title: 'Phone case' }];
        const edited = { ...make(2, 'beauty'), title: 'Smart Phone' };
        const filters = { page: 1, q: ' phone ' };
        const before = buildProductList(
            { kind: 'full', products },
            filters,
            {},
        );
        const after = buildProductList({ kind: 'full', products }, filters, {
            2: { kind: 'edited', product: edited },
        });
        expect(before.total).toBe(1);
        expect(after.total).toBe(2);
        expect(after.rows.map((p) => p.id)).toEqual([1, 2]);
    });

    test('a page response with changes fixes up its rows and total', () => {
        const products = [
            make(1, 'beauty'),
            make(2, 'beauty'),
            make(3, 'beauty'),
            make(4, 'beauty'),
        ];
        const edited = { ...make(2, 'beauty'), title: 'Renamed' };
        const result = buildProductList(
            { kind: 'page', products, total: 14 },
            { page: 1, category: 'beauty' },
            {
                1: { kind: 'deleted' },
                2: { kind: 'edited', product: edited },
                3: { kind: 'edited', product: make(3, 'furniture') },
            },
        );
        expect(result.rows).toEqual([edited, products[3]]);
        expect(result.total).toBe(12);
        expect(result.pageCount).toBe(2);
    });
});
