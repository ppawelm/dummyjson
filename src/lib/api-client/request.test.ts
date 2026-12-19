import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as z from 'zod';
import { reportUnauthorized, setAccessToken } from '../auth';
import { request } from './request';

vi.mock('../auth', async (original) => ({
    ...(await original<typeof import('../auth')>()),
    reportUnauthorized: vi.fn(),
}));

const schema = z.object({ id: z.number() });
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    setAccessToken('abc');
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    fetchMock.mockReset();
    vi.mocked(reportUnauthorized).mockClear();
    setAccessToken(null);
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status });

const sentHeaders = () => new Headers(fetchMock.mock.calls[0][1]?.headers);

test('returns only the fields in the schema', async () => {
    fetchMock.mockResolvedValue(json({ id: 1, extra: 'dropped' }));
    expect(await request('/x', schema)).toEqual({ id: 1 });
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/x');
});

test('sends the token', async () => {
    fetchMock.mockResolvedValue(json({ id: 1 }));
    await request('/x', schema);
    expect(sentHeaders().get('Authorization')).toBe('Bearer abc');
});

test('without a token, a request is refused as a 401 and never sent', async () => {
    setAccessToken(null);
    await expect(request('/x', schema)).rejects.toMatchObject({
        name: 'ApiError',
        status: 401,
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reportUnauthorized).not.toHaveBeenCalled();
});

test('the login is sent without a token and without an Authorization header', async () => {
    setAccessToken(null);
    fetchMock.mockResolvedValue(json({ id: 1 }));
    await request('/x', schema, { needsToken: false });
    expect(sentHeaders().has('Authorization')).toBe(false);
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty('needsToken');
});

test('marks a body as JSON', async () => {
    fetchMock.mockResolvedValue(json({ id: 1 }));
    await request('/x', schema, { method: 'POST', body: '{}' });
    expect(sentHeaders().get('Content-Type')).toBe('application/json');
});

test.each([
    [
        401,
        JSON.stringify({ message: 'Invalid/Expired Token!' }),
        'Invalid/Expired Token!',
    ],
    [502, '<html>Bad gateway</html>', 'The request failed (502).'],
    [
        500,
        JSON.stringify({ message: { code: 1 } }),
        'The request failed (500).',
    ],
    [500, JSON.stringify({ message: '' }), 'The request failed (500).'],
    [500, 'null', 'The request failed (500).'],
])(
    'a %i with the body %s gives the message "%s"',
    async (status, body, message) => {
        fetchMock.mockResolvedValue(new Response(body, { status }));
        await expect(request('/x', schema)).rejects.toMatchObject({
            name: 'ApiError',
            status,
            message,
        });
    },
);

const expired = () => json({ message: 'Invalid/Expired Token!' }, 401);

test('a 401 reports the token it was sent with', async () => {
    fetchMock.mockResolvedValue(expired());
    await expect(request('/x', schema)).rejects.toMatchObject({ status: 401 });
    expect(reportUnauthorized).toHaveBeenCalledExactlyOnceWith('abc');
});

test('a 401 for the login reports nothing', async () => {
    setAccessToken(null);
    fetchMock.mockResolvedValue(expired());
    await expect(
        request('/x', schema, { needsToken: false }),
    ).rejects.toMatchObject({ status: 401 });
    expect(reportUnauthorized).not.toHaveBeenCalled();
});

test('a 403 reports nothing', async () => {
    fetchMock.mockResolvedValue(json({ message: 'Forbidden' }, 403));
    await expect(request('/x', schema)).rejects.toMatchObject({ status: 403 });
    expect(reportUnauthorized).not.toHaveBeenCalled();
});

test('a 401 sends no refresh request', async () => {
    fetchMock.mockResolvedValue(expired());
    await expect(request('/x', schema)).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).not.toMatch(/\/auth\/refresh$/);
});

test('a network failure has no status', async () => {
    const cause = new TypeError('Failed to fetch');
    fetchMock.mockRejectedValue(cause);
    await expect(request('/x', schema)).rejects.toMatchObject({
        name: 'ApiError',
        status: null,
        message: 'Could not reach the server.',
        cause,
    });
});

test.each([
    ['HTML', '<html></html>'],
    ['an empty body', ''],
    ['a missing field', '{}'],
    ['a wrong type', '{"id":"1"}'],
])('a 200 with %s is an ApiError', async (_, body) => {
    fetchMock.mockResolvedValue(new Response(body));
    await expect(request('/x', schema)).rejects.toMatchObject({
        name: 'ApiError',
        status: 200,
        message: 'The server sent an unexpected response.',
        cause: expect.any(Error),
    });
});

test('a connection lost while reading a 200 body is an ApiError', async () => {
    const body = new ReadableStream({
        start: (c) => c.error(new TypeError('terminated')),
    });
    fetchMock.mockResolvedValue(new Response(body));
    await expect(request('/x', schema)).rejects.toMatchObject({
        name: 'ApiError',
        status: 200,
    });
});

// Behaves like fetch: the body fails with the signal's reason when it's cancelled.
const unfinishedResponse = (status: number, signal: AbortSignal) =>
    new Response(
        new ReadableStream({
            start: (c) =>
                signal.addEventListener('abort', () => c.error(signal.reason)),
        }),
        { status },
    );

test.each([200, 500])(
    'cancelling while the body of a %i is being read stays a cancellation',
    async (status) => {
        const controller = new AbortController();
        fetchMock.mockResolvedValue(
            unfinishedResponse(status, controller.signal),
        );
        const result = request('/x', schema, { signal: controller.signal });
        setTimeout(() => controller.abort());
        await expect(result).rejects.toMatchObject({ name: 'AbortError' });
    },
);

test('cancelling before the response arrives stays a cancellation', async () => {
    fetchMock.mockImplementation(async (_, options) => {
        options?.signal?.throwIfAborted();
        return json({ id: 1 });
    });
    await expect(
        request('/x', schema, { signal: AbortSignal.abort() }),
    ).rejects.toMatchObject({ name: 'AbortError' });
});

test('a missing API address is reported clearly', async () => {
    vi.stubEnv('VITE_API_BASE_URL', undefined);
    vi.resetModules();
    await expect(import('./request')).rejects.toThrow(
        'Set VITE_API_BASE_URL in .env. See .env.example.',
    );
});
