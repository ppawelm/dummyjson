import { expect, test } from 'vitest';
import { breakpoints, pxToRem } from './breakpoints';

test.each([
    [768, '48rem'],
    [16, '1rem'],
    [10, '0.625rem'],
    [0, '0rem'],
])('%i px is %s', (px, rem) => {
    expect(pxToRem(px)).toBe(rem);
});

test("isDesktop is the same width as Tailwind's `md:`", () => {
    expect(breakpoints.isDesktop).toBe('(min-width: 48rem)');
});
