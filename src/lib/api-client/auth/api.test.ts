import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { login } from './api';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
});

test('login returns the token and the name', async () => {
    const user = {
        accessToken: 'abc',
        firstName: 'Emily',
        lastName: 'Johnson',
    };
    fetchMock.mockResolvedValue(
        new Response(JSON.stringify({ ...user, refreshToken: 'def' })),
    );
    const credentials = { username: 'emilys', password: 'emilyspass' };
    expect(await login(credentials)).toEqual(user);
    expect(fetchMock).toHaveBeenCalledWith(
        'https://api.test/auth/login',
        expect.objectContaining({
            method: 'POST',
            body: JSON.stringify(credentials),
        }),
    );
});

test('login passes on the message for a wrong password', async () => {
    fetchMock.mockResolvedValue(
        new Response('{"message":"Invalid credentials"}', { status: 400 }),
    );
    await expect(
        login({ username: 'emilys', password: 'x' }),
    ).rejects.toMatchObject({
        name: 'ApiError',
        status: 400,
        message: 'Invalid credentials',
    });
});
