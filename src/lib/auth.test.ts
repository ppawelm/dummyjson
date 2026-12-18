import { afterEach, expect, test, vi } from 'vitest';
import {
    getAccessToken,
    onUnauthorized,
    reportUnauthorized,
    setAccessToken,
} from './auth';

afterEach(() => {
    vi.restoreAllMocks();
    setAccessToken(null);
});

test('the token is kept in sessionStorage', () => {
    setAccessToken('abc');
    expect(sessionStorage.getItem('catalog.accessToken')).toBe('abc');
});

test('the token survives a reload of the module', async () => {
    setAccessToken('abc');
    vi.resetModules();
    const fresh = await import('./auth');
    expect(fresh.getAccessToken()).toBe('abc');
});

test('setting null removes it from sessionStorage', () => {
    setAccessToken('abc');
    setAccessToken(null);
    expect(sessionStorage.getItem('catalog.accessToken')).toBeNull();
    expect(getAccessToken()).toBeNull();
});

test('works in memory when sessionStorage throws', () => {
    const denied = () => {
        throw new DOMException('denied', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(denied);
    setAccessToken('abc');
    expect(getAccessToken()).toBe('abc');
});

test('a 401 for the current token notifies listeners once per report', () => {
    const listener = vi.fn();
    const stop = onUnauthorized(listener);
    setAccessToken('abc');
    reportUnauthorized('abc');
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    reportUnauthorized('abc');
    expect(listener).toHaveBeenCalledTimes(1);
});

test('a 401 for an older token is ignored', () => {
    const listener = vi.fn();
    const stop = onUnauthorized(listener);
    setAccessToken('new');
    reportUnauthorized('old');
    expect(listener).not.toHaveBeenCalled();
    stop();
});

test('starts logged out when sessionStorage throws on load', async () => {
    setAccessToken('abc');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
    });
    vi.resetModules();
    const fresh = await import('./auth');
    expect(fresh.getAccessToken()).toBeNull();
    fresh.setAccessToken('def');
    expect(fresh.getAccessToken()).toBe('def');
});
