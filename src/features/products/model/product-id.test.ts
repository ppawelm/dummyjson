import { expect, test } from 'vitest';
import { toProductId } from './product-id';

test('a whole number is the id, also a negative one', () => {
    expect(toProductId('2')).toBe(2);
    expect(toProductId('-1')).toBe(-1);
});

test.each([undefined, '', 'abc', '1.5', '2x', ' 2'])('%j is NaN', (text) => {
    expect(toProductId(text)).toBeNaN();
});
