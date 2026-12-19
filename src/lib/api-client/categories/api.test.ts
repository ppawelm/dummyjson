import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { setAccessToken } from '@/lib/auth';
import { getCategories } from './api';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    setAccessToken('t');
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    setAccessToken(null);
    fetchMock.mockReset();
    vi.unstubAllGlobals();
});

test('getCategories returns slugs and names', async () => {
    fetchMock.mockResolvedValue(
        new Response(
            '[{"slug":"beauty","name":"Beauty","url":"https://x.dev"}]',
        ),
    );
    expect(await getCategories()).toEqual([{ slug: 'beauty', name: 'Beauty' }]);
    expect(fetchMock.mock.calls[0][0]).toBe(
        'https://api.test/auth/products/categories',
    );
});

test('getCategories can be cancelled', async () => {
    fetchMock.mockResolvedValue(new Response('[]'));
    const { signal } = new AbortController();
    await getCategories(signal);
    expect(fetchMock.mock.calls[0][1]?.signal).toBe(signal);
});
