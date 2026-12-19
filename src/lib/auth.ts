// The access token and the signed-in user's name live in sessionStorage: they survive a refresh, only in this tab
// (ADR 00008). The module variables are the fast path, and the only copies when storage is unavailable.
// Clearing the token also clears the name.
const STORAGE_KEY = 'catalog.accessToken';
const USER_NAME_KEY = 'catalog.userName';

let accessToken: string | null = readStored(STORAGE_KEY);
let userName: string | null = readStored(USER_NAME_KEY);

const unauthorizedListeners = new Set<() => void>();

export function getAccessToken() {
    return accessToken;
}

export function setAccessToken(token: string | null) {
    accessToken = token;
    store(STORAGE_KEY, token);
    if (token === null) {
        setUserName(null);
    }
}

export function getUserName() {
    return userName;
}

export function setUserName(name: string | null) {
    userName = name;
    store(USER_NAME_KEY, name);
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
    for (const listener of unauthorizedListeners) {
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
