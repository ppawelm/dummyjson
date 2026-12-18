// The access token lives in sessionStorage: it survives a refresh, only in this tab (ADR 00008).
// The module variable is the fast path, and the only copy when storage is unavailable.
const STORAGE_KEY = 'catalog.accessToken';

let accessToken: string | null = readStoredToken();

const unauthorizedListeners = new Set<() => void>();

export function getAccessToken() {
    return accessToken;
}

export function setAccessToken(token: string | null) {
    accessToken = token;
    try {
        if (token === null) {
            sessionStorage.removeItem(STORAGE_KEY);
        } else {
            sessionStorage.setItem(STORAGE_KEY, token);
        }
    } catch {
        // Storage is disabled or full. The token stays in memory for this page.
    }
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

function readStoredToken(): string | null {
    try {
        return sessionStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}
