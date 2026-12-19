# React Product Catalog

## Component documentation

| Command                   | What it does                                                      |
| ------------------------- | ----------------------------------------------------------------- |
| `npm run storybook`       | Opens Storybook, with docs and accessibility checks, on port 6006 |
| `npm run build-storybook` | Builds it as a static site in `storybook-static/`                 |

## Tests

| Command    | What it does                                                                        |
| ---------- | ----------------------------------------------------------------------------------- |
| `npm test` | Runs the component and integration tests in Vitest, with jsdom and a fake API (MSW) |

## Data fetching and caching

The app uses TanStack Query. The reasons are in [ADR 00007](.ADL/00007-data-layer.md).

### Freshness

- A product query response is fresh for 10 seconds (`staleTime`).
- "The same query" means the same query key. The key holds only what is sent to DummyJSON.
- The search text in the key is trimmed and lower-cased, so `Phone` and `phone ` share one entry. A search of only
  spaces is no search.
- A price range is not sent to DummyJSON, so changing it doesn't change the key and sends no request.
- Categories never go stale.

### Refetching policy

- A query refetches when it has a new key, when a component mounts, when the window gets focus and when the network
  reconnects. It only does so if there is no data yet or it is older than 10 seconds.
- Window focus and reconnect refetch only the queries on screen.
- There is no polling.
- Writes don't refetch. The list is updated from the local changes instead.
- There is no Refresh button.
- If a background refetch fails, the rows stay on screen. The error state shows only when nothing is cached, and its
  retry button refetches.
- A failed read is retried at most twice, and only for network errors, 429 and 5xx. Writes are never retried.

### Cache retention

- A product query is removed from the cache 5 minutes after nothing uses it (`gcTime`).
- Categories are never removed.
- Signing out clears the whole cache.
- Nothing survives a page refresh. The cache lives in memory only.

### How the list loads

The list loads in one of three ways. Each way has its own query key, so each is fresh for 10 seconds on its own.

- **A title search:** every result is loaded with one request, and the client filters, sorts and pages them. DummyJSON's
  search also matches descriptions, so its total and page boundaries would be wrong.
- **No search, no price range and no local changes:** one page is loaded from DummyJSON, which also filters by category
  and sorts. This is the first view most people see, and it downloads only one page.
- **Anything else** (a price range, or any local change): the full list is loaded, and the client does the rest. DummyJSON
  has no price filter, and one created or deleted product shifts every later page.

The client sorts titles with `Intl.Collator('en', { numeric: true })` and breaks ties by ascending id. A test checks
this order against one recorded from DummyJSON, so switching between the ways doesn't reorder rows. A page number past
the end is clamped to the last page.

## Local changes

DummyJSON accepts creates, edits and deletes but doesn't save them. The app keeps its own record of them.

- The changes live in a separate Zustand store, not in the query cache. A refetch can't overwrite them. They are applied
  on top of every fetched result, and an edited product is checked against the active filters again.
- An edit is stored from the values in the form, never from DummyJSON's response.
- Writes are optimistic. The change shows at once. If the request fails, only that product's previous entry is
  restored, so another product's successful change is kept.
- Created products get ids -1, -2 and so on. Editing or deleting one changes it locally and sends no request, because
  DummyJSON doesn't know it.
- With no sort chosen, products created in this session come first, newest first.
- Signing out clears the store.

Changes are kept only for this session. DummyJSON doesn't save them, so a page refresh loses them.

## Authentication

Sign in with DummyJSON's demo account: username `emilys`, password `emilyspass`. The login page shows it too. The reasons
for the choices below are in [ADR 00008](.ADL/00008-auth-and-token-storage.md).

### Token storage

- The access token is kept in `sessionStorage`, under the key `catalog.accessToken`. Every product and category request
  sends it as `Authorization: Bearer <token>`.
- A page refresh keeps you signed in. Closing the tab signs you out. A new tab opened on its own asks you to sign in, but
  a duplicated tab, or a page opened from this one with `window.open`, starts with a copy of the login.
- If `sessionStorage` is unavailable, the token is kept in memory, so you stay signed in until the page is refreshed.
- **The trade-off:** any script running on the page can read `sessionStorage`. A script injected through a cross-site
  scripting (XSS) bug could copy the token and use it elsewhere until it expires, for up to 60 minutes. React's escaping
  of rendered text is what guards against that here, and a Content Security Policy would add more. No storage in the
  browser stops an injected script from sending requests while the page is open.
- `localStorage` was turned down because the token would stay on disk across tabs and restarts. Memory only was turned
  down because every refresh would mean signing in again.

### Expiry

- There is no refresh token. DummyJSON returns one, but the app ignores it. It lasts 30 days, which would make it a much
  more valuable target than the 60-minute access token.
- When the token expires, the next request gets a 401. The app signs you out, which clears the token, the cached data and
  this session's local changes. It then sends you to `/login`, and back to the same page after you sign in. The login
  page says the session expired and that this session's changes were lost.
- Every private page checks for a token before it opens. Without one, you're sent to `/login` and brought back
  afterwards. The page to return to must be a path inside the app, so a crafted link can't send you to another site.

## Improvements for later

**A backend-for-frontend (BFF) for authentication.** A small server on the same origin as the app would keep the tokens
in `HttpOnly; Secure; SameSite=Strict` cookies, where page scripts can't read them. An injected script would have no token
to take away. The BFF would use the refresh token, even if it handled only authentication: it would keep the 30-day
refresh token in its cookie, refresh the access token when it expires, and give the page only short-lived access tokens.
Users would no longer be signed out every hour and lose their local changes. A BFF's cookie belongs to the whole browser,
so a login would no longer be limited to one tab.
