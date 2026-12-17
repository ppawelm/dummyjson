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
                {
                    kind: 'page',
                    request: { kind: 'page', page: 1 },
                    products,
                    total: 25,
                },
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
            {
                kind: 'page',
                request: { kind: 'page', page: 1, category: 'beauty' },
                products,
                total: 14,
            },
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

    test('a page response kept while a created product is added and deleted stays as served', () => {
        // Created products are only in the full list, so the page shows them once it arrives.
        const products = range(10).map((id) => make(id, 'beauty'));
        const response = {
            kind: 'page' as const,
            request: { kind: 'page' as const, page: 1 },
            products,
            total: 194,
        };
        const served = { rows: products, total: 194, page: 1, pageCount: 20 };
        const created = buildProductList(
            response,
            { page: 1 },
            {
                [-1]: { kind: 'created', product: make(-1, 'beauty') },
            },
        );
        const deleted = buildProductList(response, { page: 1 }, {});
        expect(created).toEqual(served);
        expect(deleted).toEqual(served);
    });

    test('an edit under a sort keeps its row in the server order until the full list arrives', () => {
        const products = [make(1, 'beauty', 5), make(2, 'beauty', 10)];
        const edited = make(1, 'beauty', 50);
        const result = buildProductList(
            {
                kind: 'page',
                request: {
                    kind: 'page',
                    page: 1,
                    sortBy: 'price',
                    order: 'asc',
                },
                products,
                total: 2,
            },
            { page: 1, sortBy: 'price', order: 'asc' },
            { 1: { kind: 'edited', product: edited } },
        );
        expect(result.rows).toEqual([edited, products[1]]);
        expect(result.total).toBe(2);
    });

    describe("another view's page, kept on screen while this view loads", () => {
        const products = range(10).map((id) =>
            make(id, id % 2 === 0 ? 'beauty' : 'fragrances'),
        );
        const response = {
            kind: 'page' as const,
            request: { kind: 'page' as const, page: 1 },
            products,
            total: 194,
        };
        const served = { rows: products, total: 194, page: 1, pageCount: 20 };

        test('is shown as served after a category change', () => {
            expect(
                buildProductList(
                    response,
                    { page: 1, category: 'furniture' },
                    {},
                ),
            ).toEqual(served);
        });

        test('is shown as served after a price range is set', () => {
            expect(
                buildProductList(response, { page: 1, minPrice: 500 }, {}),
            ).toEqual(served);
        });

        test('keeps its own page number after a page change', () => {
            expect(buildProductList(response, { page: 2 }, {})).toEqual(served);
        });

        test('is not fixed up for local changes', () => {
            expect(
                buildProductList(
                    response,
                    { page: 1, category: 'beauty' },
                    {
                        2: { kind: 'deleted' },
                    },
                ),
            ).toEqual(served);
        });
    });
});
