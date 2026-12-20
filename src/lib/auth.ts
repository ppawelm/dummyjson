import { useSyncExternalStore } from 'react';

// The access token and the signed-in user's name live in sessionStorage: they survive a refresh, only in this tab
// (ADR 00008). The module variables are the fast path, and the only copies when storage is unavailable.
// Clearing the token also clears the name.
const STORAGE_KEY = 'catalog.accessToken';
const USER_NAME_KEY = 'catalog.userName';

let accessToken: string | null = readStored(STORAGE_KEY);
let userName: string | null = readStored(USER_NAME_KEY);

/** The token whose 401 ended the last session, until the next login. Signing out by hand leaves it empty. */
let expiredToken: string | null = null;

const unauthorizedListeners = new Set<() => void>();
const sessionListeners = new Set<() => void>();

export function getAccessToken() {
    return accessToken;
}

export function setAccessToken(token: string | null) {
    accessToken = token;
    store(STORAGE_KEY, token);
    if (token === null) {
        setUserName(null);
    } else {
        expiredToken = null;
        notifySessionListeners();
    }
}

/**
 * Whether a 401, and not a sign-out by hand, ended the session of `token`. `null` asks about the last session, for work
 * that started after it ended, while the page was still on screen. False again after the next login.
 */
export function hasSessionExpired(token: string | null): boolean {
    return expiredToken !== null && (token === null || token === expiredToken);
}

export function getUserName() {
    return userName;
}

export function setUserName(name: string | null) {
    userName = name;
    store(USER_NAME_KEY, name);
    notifySessionListeners();
}

/**
 * The token, for a component or a hook, which renders again when it changes. One that calls `getAccessToken()` while it
 * renders can keep showing an old value (ADR 00017).
 */
export function useAccessToken() {
    return useSyncExternalStore(onSessionChange, getAccessToken);
}

/** The signed-in user's name, for a component or a hook, which renders again when it changes. */
export function useUserName() {
    return useSyncExternalStore(onSessionChange, getUserName);
}

/** Calls `listener` when a request is rejected for the current token. Returns a function that stops it. */
export function onUnauthorized(listener: () => void): () => void {
    unauthorizedListeners.add(listener);
    return () => {
        unauthorizedListeners.delete(listener);
    };
}

/**
 * Reports a 401 for a request sent with `sentToken`. A 401 for an older token is ignored, so several failing requests
 * end the session once, and a late answer from before a new login can't end the new session.
 */
export function reportUnauthorized(sentToken: string) {
    if (sentToken !== accessToken) {
        return;
    }
    // Before the listeners, because they log out, and the token is gone then.
    expiredToken = sentToken;
    for (const listener of unauthorizedListeners) {
        listener();
    }
}

/** Calls `listener` when the token or the name is set or cleared. Returns a function that stops it. */
function onSessionChange(listener: () => void): () => void {
    sessionListeners.add(listener);
    return () => {
        sessionListeners.delete(listener);
    };
}

function notifySessionListeners() {
    for (const listener of sessionListeners) {
        listener();
    }
}

function store(key: string, value: string | null) {
    try {
        if (value === null) {
            sessionStorage.removeItem(key);
        } else {
            sessionStorage.setItem(key, value);
        }
    } catch {
        // Storage is disabled or full. The value stays in memory for this page.
    }
}

function readStored(key: string): string | null {
    try {
        return sessionStorage.getItem(key);
    } catch {
        return null;
    }
}
