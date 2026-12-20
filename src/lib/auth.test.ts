import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import {
    getAccessToken,
    getUserName,
    hasSessionExpired,
    onUnauthorized,
    reportUnauthorized,
    setAccessToken,
    setUserName,
    useAccessToken,
    useUserName,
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

test('clearing the token also clears the name', () => {
    setAccessToken('t');
    setUserName('Emily');
    expect(sessionStorage.getItem('catalog.userName')).toBe('Emily');
    setAccessToken(null);
    expect(getUserName()).toBeNull();
    expect(sessionStorage.length).toBe(0);
});

test('the name survives a reload of the module', async () => {
    setAccessToken('t');
    setUserName('Emily');
    vi.resetModules();
    const fresh = await import('./auth');
    expect(fresh.getUserName()).toBe('Emily');
});

test('a new name replaces the old one, and null removes it', () => {
    setUserName('Emily');
    setUserName('Michael');
    expect(getUserName()).toBe('Michael');
    setUserName(null);
    expect(getUserName()).toBeNull();
    expect(sessionStorage.getItem('catalog.userName')).toBeNull();
});

test('the name works in memory when sessionStorage throws', () => {
    const denied = () => {
        throw new DOMException('denied', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(denied);
    setUserName('Emily');
    expect(getUserName()).toBe('Emily');
    setAccessToken(null);
    expect(getUserName()).toBeNull();
});

test('has no name when sessionStorage throws on load', async () => {
    setUserName('Emily');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
    });
    vi.resetModules();
    const fresh = await import('./auth');
    expect(fresh.getUserName()).toBeNull();
});

test('a 401 for the current token marks its session as expired, before the listeners run', () => {
    setAccessToken('abc');
    expect(hasSessionExpired('abc')).toBe(false);
    const seen: boolean[] = [];
    const stop = onUnauthorized(() => {
        seen.push(hasSessionExpired('abc'));
        setAccessToken(null);
    });

    reportUnauthorized('abc');
    stop();

    expect(seen).toEqual([true]);
    // Still known after the log-out, also for a write that starts then, without a token.
    expect(hasSessionExpired('abc')).toBe(true);
    expect(hasSessionExpired(null)).toBe(true);
    // Not for a write from an even earlier session, which may be someone else's.
    expect(hasSessionExpired('older')).toBe(false);
});

test('signing out by hand is not an expired session, also when a 401 comes later', () => {
    setAccessToken('abc');
    setAccessToken(null);
    reportUnauthorized('abc');
    expect(hasSessionExpired('abc')).toBe(false);
    expect(hasSessionExpired(null)).toBe(false);
});

test('a 401 for an older token does not mark the session as expired', () => {
    setAccessToken('new');
    reportUnauthorized('old');
    expect(hasSessionExpired('old')).toBe(false);
    expect(hasSessionExpired('new')).toBe(false);
});

test('a new login forgets that the last session expired', () => {
    setAccessToken('abc');
    reportUnauthorized('abc');
    setAccessToken(null);
    setAccessToken('def');
    expect(hasSessionExpired('abc')).toBe(false);
    expect(hasSessionExpired('def')).toBe(false);
});

test('useAccessToken and useUserName follow the session', () => {
    const { result, unmount } = renderHook(() => [
        useAccessToken(),
        useUserName(),
    ]);
    expect(result.current).toEqual([null, null]);

    act(() => setAccessToken('abc'));
    expect(result.current).toEqual(['abc', null]);
    act(() => setUserName('Emily'));
    expect(result.current).toEqual(['abc', 'Emily']);
    act(() => setAccessToken(null));
    expect(result.current).toEqual([null, null]);

    unmount();
});
