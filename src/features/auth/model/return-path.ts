/** The query parameter on the login page that holds the page to return to. */
export const RETURN_PARAM = 'from';

const REASON_PARAM = 'reason';
const SESSION_EXPIRED = 'expired';

// Any origin works: it only shows whether `from` would leave the app.
const APP_ORIGIN = 'http://catalog.invalid';

/**
 * Returns `from` if it's a path inside the app, otherwise `fallback`. Rejects other sites, including the forms browsers
 * read as one: `//host`, `/\host` and a path with a tab or newline that the URL parser strips.
 */
export function safeReturnPath(from: string | null, fallback: string): string {
    if (!from?.startsWith('/') || from[1] === '/' || from[1] === '\\') {
        return fallback;
    }
    return new URL(from, APP_ORIGIN).origin === APP_ORIGIN ? from : fallback;
}

/** The login page's address, with `returnTo` as the page to come back to. `expired` says why the user is there. */
export function loginUrl(
    loginPath: string,
    returnTo: string,
    { expired = false }: { expired?: boolean } = {},
): string {
    const params = new URLSearchParams({ [RETURN_PARAM]: returnTo });
    if (expired) {
        params.set(REASON_PARAM, SESSION_EXPIRED);
    }
    return `${loginPath}?${params}`;
}

/** Whether the login page was opened because the session expired. */
export function isSessionExpired(params: URLSearchParams): boolean {
    return params.get(REASON_PARAM) === SESSION_EXPIRED;
}
