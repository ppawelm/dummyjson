import { expect, test } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { createQueryClient, shouldRetry } from '@/lib/query-client';

test('product queries are fresh for 10 s and kept for 5 min', () => {
    const { queries } = createQueryClient().getDefaultOptions();
    expect(queries).toMatchObject({ staleTime: 10_000, gcTime: 300_000 });
    expect(queries?.refetchInterval).toBeUndefined();
});

test('writes are never retried and never paused offline', () => {
    expect(createQueryClient().getDefaultOptions().mutations).toMatchObject({
        retry: 0,
        networkMode: 'always',
    });
});

test.each([
    [new ApiError('x', null), 0, true],
    [new ApiError('x', 503), 1, true],
    [new ApiError('x', 429), 0, true],
    [new ApiError('x', 503), 2, false],
    [new ApiError('x', 404), 0, false],
    [new ApiError('x', 401), 0, false],
    [new Error('bug'), 0, false],
])('shouldRetry(%o, after %i failures) is %s', (error, failures, expected) => {
    expect(shouldRetry(failures, error)).toBe(expected);
});
