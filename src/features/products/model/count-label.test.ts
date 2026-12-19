import { expect, test } from 'vitest';
import { countLabel } from './count-label';

test.each([
    {
        page: 1,
        pageSize: 10,
        rows: 10,
        total: 194,
        label: 'Showing 1–10 of 194 products',
    },
    {
        page: 20,
        pageSize: 10,
        rows: 4,
        total: 194,
        label: 'Showing 191–194 of 194 products',
    },
    {
        page: 2,
        pageSize: 50,
        rows: 50,
        total: 194,
        label: 'Showing 51–100 of 194 products',
    },
    {
        page: 1,
        pageSize: 20,
        rows: 11,
        total: 11,
        label: 'Showing 11 of 11 products',
    },
    {
        page: 1,
        pageSize: 10,
        rows: 1,
        total: 1,
        label: 'Showing 1 of 1 product',
    },
    { page: 1, pageSize: 10, rows: 0, total: 0, label: 'No products' },
])('$label', ({ page, pageSize, rows, total, label }) => {
    expect(countLabel(page, pageSize, rows, total)).toBe(label);
});

test('a last page with one row keeps the range, so it does not read as the whole list', () => {
    expect(countLabel(2, 10, 1, 11)).toBe('Showing 11–11 of 11 products');
});
