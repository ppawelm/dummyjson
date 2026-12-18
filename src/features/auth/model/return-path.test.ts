import { expect, test } from 'vitest';
import {
    isSessionExpired,
    loginUrl,
    RETURN_PARAM,
    safeReturnPath,
} from './return-path';

test.each(['/', '/?q=phone&page=2', '/products/1/edit', '/products/new#x'])(
    '%s is kept',
    (from) => expect(safeReturnPath(from, '/')).toBe(from),
);

test.each([
    null,
    '',
    'products',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    'https://evil.example/',
    'javascript:alert(1)',
])('%s falls back', (from) =>
    expect(safeReturnPath(from, '/home')).toBe('/home'),
);

test('loginUrl encodes the path and query', () => {
    expect(loginUrl('/login', '/?q=a&page=2')).toBe(
        '/login?from=%2F%3Fq%3Da%26page%3D2',
    );
});

test('a loginUrl round-trips through safeReturnPath', () => {
    const from = new URL(
        loginUrl('/login', '/?q=a b'),
        'http://x',
    ).searchParams.get(RETURN_PARAM);
    expect(safeReturnPath(from, '/')).toBe('/?q=a b');
});

test('loginUrl can mark an expired session', () => {
    const url = loginUrl('/login', '/x', { expired: true });
    expect(url).toBe('/login?from=%2Fx&reason=expired');
    expect(isSessionExpired(new URL(url, 'http://x').searchParams)).toBe(true);
});

test('a plain loginUrl is not an expired session', () => {
    const url = loginUrl('/login', '/x');
    expect(isSessionExpired(new URL(url, 'http://x').searchParams)).toBe(false);
});
