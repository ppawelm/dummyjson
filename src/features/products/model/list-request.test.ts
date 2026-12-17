import { expect, test } from 'vitest';
import { chooseListRequest, type ListRequest } from './list-request';
import type { ProductFilters } from './product-filters';

test.each<[ProductFilters, boolean, ListRequest]>([
    [
        { page: 2, sortBy: 'price', order: 'asc' },
        false,
        { kind: 'page', page: 2, sortBy: 'price', order: 'asc' },
    ],
    [
        { page: 1, category: 'beauty' },
        false,
        { kind: 'page', page: 1, category: 'beauty' },
    ],
    [
        { page: 1, q: ' Phone ', category: 'beauty' },
        false,
        { kind: 'search', q: 'phone' },
    ],
    [{ page: 1, q: '   ' }, false, { kind: 'page', page: 1 }],
    [{ page: 1, minPrice: 10 }, false, { kind: 'all' }],
    [{ page: 1 }, true, { kind: 'all' }],
    [{ page: 1, q: 'phone' }, true, { kind: 'search', q: 'phone' }],
])('%o with local changes %s asks for %o', (filters, changed, expected) => {
    expect(chooseListRequest(filters, changed)).toEqual(expected);
});
