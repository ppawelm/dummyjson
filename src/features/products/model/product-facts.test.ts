import { expect, test } from 'vitest';
import { factRows } from './product-facts';

const apple = {
    rating: 4.19,
    stock: 8,
    shippingInformation: 'Ships in 2 weeks',
    warrantyInformation: '3 year warranty',
    returnPolicy: '90 days return policy',
};

test('the facts become rows in the spec order', () => {
    expect(factRows(apple)).toEqual([
        { label: 'Rating', value: '4.19 / 5' },
        { label: 'Stock', value: '8 left' },
        { label: 'Shipping', value: 'Ships in 2 weeks' },
        { label: 'Warranty', value: '3 year warranty' },
        { label: 'Returns', value: '90 days return policy' },
    ]);
});

test('a stock of 0 is out of stock', () => {
    expect(factRows({ stock: 0 })).toEqual([
        { label: 'Stock', value: 'Out of stock' },
    ]);
});

test('a rating of 0 keeps its row', () => {
    expect(factRows({ rating: 0 })).toEqual([
        { label: 'Rating', value: '0 / 5' },
    ]);
});

test('empty text has no row', () => {
    expect(
        factRows({
            ...apple,
            shippingInformation: '',
            warrantyInformation: '',
            returnPolicy: '',
        }),
    ).toEqual([
        { label: 'Rating', value: '4.19 / 5' },
        { label: 'Stock', value: '8 left' },
    ]);
});

test('no facts give no rows', () => {
    expect(factRows({})).toEqual([]);
});
