import { describe, expect, test } from 'vitest';
import { sortOptions, type FilterFormValues } from './filter-form';
import {
    applyFilterValues,
    filterValues,
    fromProductSort,
    parseFilters,
    parsePriceRange,
    toProductSort,
    toSearchParams,
} from './filters';

const parse = (search: string) => parseFilters(new URLSearchParams(search));

test.each([
    ['', { page: 1 }],
    ['q=red+lip', { q: 'red lip', page: 1 }],
    [
        'category=groceries&maxPrice=5',
        { category: 'groceries', maxPrice: 5, page: 1 },
    ],
    ['sortBy=price', { sortBy: 'price', order: 'asc', page: 1 }],
    [
        'sortBy=price&order=desc&page=2',
        { sortBy: 'price', order: 'desc', page: 2 },
    ],
    ['pageSize=20', { pageSize: 20, page: 1 }],
])('%s is read and written back the same', (search, filters) => {
    expect(parse(search)).toEqual(filters);
    expect(toSearchParams(parse(search)).toString()).toBe(search);
});

test.each([
    'page=0',
    'page=abc',
    'page=1.5',
    'pageSize=15',
    'sortBy=rating',
    'order=desc',
    'minPrice=abc',
    'minPrice=-1',
    'minPrice=1e3',
    'minPrice=10&maxPrice=5',
    'q=+++',
    'category=',
])('%s is ignored', (search) => {
    expect(parse(search)).toEqual({ page: 1 });
});

test.each(['123', 'a+b & c%'])('the search %s survives the URL', (q) => {
    const search = toSearchParams({ q, page: 1 }).toString();
    expect(parse(search).q).toBe(q);
});

test.each([
    ['', '', {}],
    ['5', '', { minPrice: 5 }],
    ['5.', '9.99', { minPrice: 5, maxPrice: 9.99 }],
    ['0', '.5', { minPrice: 0, maxPrice: 0.5 }],
    ['5', '5', { minPrice: 5, maxPrice: 5 }],
    ['5 ', ' 50 ', { minPrice: 5, maxPrice: 50 }],
    ['  ', ' ', {}],
    ['abc', '', { error: 'Enter prices as numbers, such as 5 or 9.99.' }],
    ['9,99', '', { error: 'Enter prices as numbers, such as 5 or 9.99.' }],
    ['5 0', '', { error: 'Enter prices as numbers, such as 5 or 9.99.' }],
    ['.', '', { error: 'Enter prices as numbers, such as 5 or 9.99.' }],
    ['10', '5', { error: "The minimum can't be higher than the maximum." }],
])('prices "%s" to "%s"', (min, max, expected) => {
    expect(parsePriceRange(min, max)).toEqual(expected);
});

// JavaScript writes these as `Infinity` and `1e+21`, which the URL couldn't be read back from.
test.each(['9'.repeat(400), '1' + '0'.repeat(21)])(
    'a price with too many digits is not a price',
    (price) => {
        expect(parsePriceRange(price, '')).toHaveProperty('error');
        expect(parse(`maxPrice=${price}`)).toEqual({ page: 1 });
    },
);

test('a wrong price in the URL leaves the other one in place', () => {
    expect(parse('minPrice=abc&maxPrice=5')).toEqual({ maxPrice: 5, page: 1 });
});

test('an ascending order and default values are read, but never written', () => {
    const filters = parse('order=asc&sortBy=price&page=1&pageSize=10');
    expect(filters).toEqual({ sortBy: 'price', order: 'asc', page: 1 });
    expect(toSearchParams({ ...filters, pageSize: 10 }).toString()).toBe(
        'sortBy=price',
    );
});

test('every sort option becomes filters and back', () => {
    expect(sortOptions[0]).toEqual({
        value: 'default',
        label: 'Default order',
    });
    for (const { value } of sortOptions) {
        expect(toProductSort({ page: 1, ...fromProductSort(value) })).toBe(
            value,
        );
    }
});

test('the default order removes the sorting from other filters', () => {
    const filters = parse('sortBy=price&order=desc');
    expect({ ...filters, ...fromProductSort('default') }).toEqual({ page: 1 });
});

const fields = (v: Partial<FilterFormValues> = {}): FilterFormValues => ({
    search: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    ...v,
});

test('filterValues shows the URL in the fields', () => {
    expect(
        filterValues({ q: 'red', category: 'beauty', minPrice: 5, page: 2 }),
    ).toEqual(fields({ search: 'red', category: 'beauty', minPrice: '5' }));
});

describe('applyFilterValues', () => {
    test('text that makes no difference keeps the page', () => {
        expect(
            applyFilterValues(
                { q: 'red', page: 3 },
                fields({ search: 'red ' }),
            ),
        ).toEqual({ filters: { q: 'red', page: 3 } });
    });
    test('another list starts at page 1, even with a chosen page', () => {
        expect(
            applyFilterValues({ page: 3 }, fields({ search: 'red' }), {
                page: 4,
            }).filters,
        ).toEqual({ q: 'red', page: 1 });
    });
    test('a page in the same list is kept', () => {
        expect(
            applyFilterValues({ page: 3 }, fields(), { page: 4 }).filters,
        ).toEqual({ page: 4 });
    });
    test('a wrong price range keeps the prices and says why', () => {
        expect(
            applyFilterValues(
                { maxPrice: 5, page: 1 },
                fields({ minPrice: '10', maxPrice: '5' }),
            ),
        ).toEqual({
            filters: { maxPrice: 5, page: 1 },
            priceError: "The minimum can't be higher than the maximum.",
        });
    });
    test('empty fields remove the filters and keep sorting and page size', () => {
        expect(
            applyFilterValues(
                {
                    q: 'a',
                    category: 'beauty',
                    minPrice: 1,
                    sortBy: 'price',
                    order: 'asc',
                    pageSize: 20,
                    page: 2,
                },
                fields(),
            ).filters,
        ).toEqual({ sortBy: 'price', order: 'asc', pageSize: 20, page: 1 });
    });
});
