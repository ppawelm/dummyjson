# Login and token storage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Users log in at `/login`, the access token is kept in `sessionStorage`, every private page requires a token,
and an expired or rejected token logs the user out and sends them to `/login` and back.

**Architecture:** `lib/auth.ts` stays the token store, now backed by `sessionStorage`, and gains a small "unauthorized"
signal that `request.ts` raises on a 401. The app layer listens for that signal, calls the existing `logOut()` and
redirects. A React Router `middleware` guards the private routes, and another sends a logged-in user away from
`/login`. A new `features/auth` feature holds the login request, hook, form and the pure return-path rules.

**Tech Stack:** React 19, TypeScript 6, React Router 8.5.4 (data mode, `middleware` without a flag), TanStack Query 5,
Zod 4, Vitest 5 with jsdom, Testing Library (no `user-event`, so tests use `fireEvent`).

**Spec:** `.ADL/00008-auth-and-token-storage.md` (accepted 2026-12-18), with ADR 00002 (folders), 00003 (import rules),
00004 (login check as `middleware`, safe return address), 00005 (client reports a 401) and 00006 (form schemas next to
the form).

## Decisions from the ADR (fixed)

- The token lives in `sessionStorage`: it survives a refresh, only in the current tab.
- No refresh token. The refresh token in the login response is ignored, never stored. `expiresInMins` is not sent, so
  the token lasts DummyJSON's default 60 minutes.
- A 401 calls `logOut()` (token, query cache and local changes) and redirects to `/login?from=<path and query>`.
- After login, go to `from` if it's a path inside the app, otherwise to `/`.
- The README covers the trade-offs and names a BFF, which would use the refresh token, as the improvement for later.

## Decisions this plan makes (open to review)

- **The 401 signal lives in `lib/auth.ts`.** `lib/` may not import `app/`, so `request.ts` can't call `logOut()`.
  `request.ts` calls `reportUnauthorized(sentToken)`, and `app/session-expiry.ts` subscribes with `onUnauthorized`.
  This catches queries and mutations alike, without touching the query client.
- **A 401 only counts if it was for the current token.** `reportUnauthorized(sentToken)` does nothing unless
  `sentToken === getAccessToken()`. Several requests failing together log out once, and a late 401 from before a new
  login can't log the new session out.
- **The return parameter is `from`**, and the rules live in `features/auth/model/return-path.ts`, so `app/` and the
  login page share them.
- **The login page shows the demo credentials** as a hint under the form. The fields are not prefilled.
- **A "Log out" button goes in the header.** `AppShell` gets an optional `actions` slot, because `components/` may not
  import `app/`.
- **`router.tsx` exports `routes`** as well as `router`, so tests can build a memory router from the real route table.

## Global Constraints

- Storage key: `catalog.accessToken`, defined once in `lib/auth.ts`.
- Import rules from ADR 00003 hold: routes and feature components use `features/auth/hooks/`, never `api/`; only
  `features/auth/api/` imports `@/lib/api-client`; `model/` imports nothing from npm.
- Every user-facing message is a full sentence written for users. Form errors are tied to their field with
  `aria-invalid` and `aria-describedby`.
- Tests that set a token clean up with `setAccessToken(null)`, because `sessionStorage` now outlives a test.
- Commit on `development`. Never stage `docs/` or `.superpowers/`.
- Verify each task with: `npx tsc -b`, `npx eslint .`, `npx vitest run`.

## Review Focus

1. **Several requests get a 401 at once** (the list and categories load together). The user is logged out and
   redirected once, and the `from` address is the page they were on, not `/login`. Test in Task 4.
2. **A crafted `from`** such as `//evil.example`, `/\evil.example`, `https://evil.example`, `/%09/evil.example` or
   `javascript:alert(1)` must land on `/`. Test in Task 2.
3. **`sessionStorage` is unavailable or throws** (storage disabled, quota). Login still works for the page's lifetime,
   kept in memory. Test in Task 1.
4. **A logged-in user opens `/login`**, for example from a bookmark or with the Back button. They are sent on, and
   don't see a login form while logged in. Test in Task 3.
5. **A double submit or Enter pressed twice on the login form** sends one request. The button is disabled while
   pending. Test in Task 5.

---

### Task 1: Token in sessionStorage, and the unauthorized signal

**Files:**

- Modify: `src/lib/auth.ts`
- Modify: `src/lib/api-client/request.ts`
- Test: `src/lib/auth.test.ts` (new), `src/lib/api-client/request.test.ts`

**Interfaces:**

- Produces, in `@/lib/auth`:
    - `getAccessToken(): string | null` and `setAccessToken(token: string | null): void` (same signatures as today)
    - `onUnauthorized(listener: () => void): () => void`, which returns an unsubscribe function
    - `reportUnauthorized(sentToken: string): void`

- [ ] **Step 1: Write the failing tests in `src/lib/auth.test.ts`**

```ts
afterEach(() => setAccessToken(null));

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
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
    });
    setAccessToken('abc');
    expect(getAccessToken()).toBe('abc');
    vi.restoreAllMocks();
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
    onUnauthorized(listener);
    setAccessToken('new');
    reportUnauthorized('old');
    expect(listener).not.toHaveBeenCalled();
});
```

Add to `request.test.ts`:

- `'a 401 reports the token it was sent with'`: spy on `reportUnauthorized` via
  `vi.mock('../auth', async (orig) => ({ ...(await orig()), reportUnauthorized: vi.fn() }))`, set token `'abc'`, answer
  401, expect the call to reject as today and `reportUnauthorized` to have been called with `'abc'`.
- `'a 401 without a token reports nothing'`: no token, 401, `reportUnauthorized` not called.
- `'a 403 reports nothing'`: token set, 403, not called.
- `'a 401 sends no refresh request'`: token set, 401. `fetch` was called exactly once, and never with a URL ending in
  `/auth/refresh` (ADR 00008, Confirmation).

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/lib/auth.test.ts src/lib/api-client/request.test.ts`
Expected: FAIL. `sessionStorage` stays empty, and `onUnauthorized` and `reportUnauthorized` aren't exported.

- [ ] **Step 3: Implement**

In `lib/auth.ts`: a module variable is the fast path. It's read from `sessionStorage` when the module loads, and written
through on every `setAccessToken`. Every storage call is wrapped in `try/catch`, so a failure leaves only the memory
copy. Listeners are kept in a `Set`. `reportUnauthorized` returns early unless `sentToken === getAccessToken()`. Replace
the "Kept in memory until..." comment with one line pointing to ADR 00008.

In `request.ts`: `send` reads the token once and uses it for the header. `request` gets that same token back, for
example by having `send` return `{ response, token }`, and calls `reportUnauthorized(token)` when
`response.status === 401 && token`, before throwing the `ApiError` as today.

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/lib`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth.ts src/lib/auth.test.ts src/lib/api-client/request.ts src/lib/api-client/request.test.ts
git commit -m "feat: keep the access token in sessionStorage and report a 401"
```

### Task 2: Return-path rules

**Files:**

- Create: `src/features/auth/model/return-path.ts`
- Test: `src/features/auth/model/return-path.test.ts`

**Interfaces:**

- Produces, in `@/features/auth/model/return-path`:
    - `RETURN_PARAM = 'from'`
    - `safeReturnPath(from: string | null, fallback: string): string`
    - `loginUrl(loginPath: string, returnTo: string): string`, which gives `` `${loginPath}?from=${encoded}` ``
      using `URLSearchParams`

- [ ] **Step 1: Write the failing tests**

```ts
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
```

- [ ] **Step 2: Run and see them fail**

Run: `npx vitest run src/features/auth/model`
Expected: FAIL. The module doesn't exist.

- [ ] **Step 3: Implement**

`safeReturnPath` returns `from` only if it starts with `/`, its second character isn't `/` or `\`, and
`new URL(from, 'http://catalog.invalid')` still has that origin. The URL parser strips tabs, which catches `/\t/`.
Otherwise it returns `fallback`. It uses no npm imports, since this is `model/`.

- [ ] **Step 4: Run and see them pass**

Run: `npx vitest run src/features/auth/model`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/auth/model
git commit -m "feat: add the safe return-path rules for login"
```

### Task 3: Route guards

**Files:**

- Create: `src/app/auth-middleware.ts`
- Modify: `src/app/router.tsx`
- Test: `src/app/auth-middleware.test.tsx`

**Interfaces:**

- Consumes: `getAccessToken` (Task 1), `safeReturnPath`, `loginUrl` and `RETURN_PARAM` (Task 2), `paths` from
  `@/config/paths`.
- Produces:
    - In `app/auth-middleware.ts`: `requireLogin: MiddlewareFunction` and `skipLoginWhenLoggedIn: MiddlewareFunction`
    - In `app/router.tsx`: `routes: RouteObject[]`, plus `router = createBrowserRouter(routes)`

- [ ] **Step 1: Write the failing tests**

Each test builds `createMemoryRouter(routes, { initialEntries: [url] })`, renders `<RouterProvider router={r} />`
inside a `QueryClientProvider`, and waits for `r.state.location`. Clean up with `setAccessToken(null)`.

- `'a visitor without a token is sent to /login with the page to return to'`: `/products/new?x=1` gives pathname
  `/login`, and `searchParams.get('from')` is `'/products/new?x=1'`.
- `'a logged-in user reaches a private page'`: token set, `/products/new` stays on `/products/new`.
- `'a logged-in user on /login goes to from'`: token set, `/login?from=%2Fproducts%2F1` gives `/products/1`.
- `'a logged-in user on /login with an unsafe from goes to /'`: `/login?from=%2F%2Fevil.example` gives `/`.
- `'/login without a token shows the login page'`: stays on `/login`.
- `'an unknown path without a token shows the 404 page'`: `/nope` stays on `/nope`. The 404 page isn't guarded.

- [ ] **Step 2: Run and see them fail**

Run: `npx vitest run src/app/auth-middleware.test.tsx`
Expected: FAIL. `routes` isn't exported, and private pages aren't guarded.

- [ ] **Step 3: Implement**

`requireLogin`: if there's no token, `throw redirect(loginUrl(paths.login, pathname + search))`, taking both from
`new URL(request.url)`. `skipLoginWhenLoggedIn`: if there's a token,
`throw redirect(safeReturnPath(url.searchParams.get(RETURN_PARAM), paths.products))`.

In `router.tsx`, add `middleware: [requireLogin]` to the `AppLayout` parent, which replaces the TODO, and
`middleware: [skipLoginWhenLoggedIn]` to the login route. Export `routes`.

- [ ] **Step 4: Run and see them pass**

Run: `npx vitest run src/app`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/app/auth-middleware.ts src/app/auth-middleware.test.tsx src/app/router.tsx
git commit -m "feat: guard private routes and skip the login page when logged in"
```

### Task 4: Log out and redirect on a 401

**Files:**

- Create: `src/app/session-expiry.ts`
- Modify: `src/app/provider.tsx`
- Test: `src/app/session-expiry.test.ts`

**Interfaces:**

- Consumes: `onUnauthorized` (Task 1), `loginUrl` (Task 2), `logOut` from `./log-out`, `paths`.
- Produces: `listenForSessionExpiry(router: DataRouter): () => void`. `DataRouter` is the type exported by
  `react-router`.

- [ ] **Step 1: Write the failing tests**

Use `createMemoryRouter(routes, { initialEntries: ['/?q=a&page=2'] })` with token `'abc'`, call
`listenForSessionExpiry(router)`, and stop it in `afterEach`.

- `'a 401 logs out and goes to /login with the page to return to'`: `reportUnauthorized('abc')`. Then
  `getAccessToken()` is null, the query cache is empty, `getLocalChange(1)` (recorded beforehand) is undefined, the
  pathname is `/login`, and `from` is `'/?q=a&page=2'`.
- `'several 401s at once log out once'`: spy on `router.navigate`, call `reportUnauthorized('abc')` three times, and
  expect one navigation whose `from` is `'/?q=a&page=2'`.

- [ ] **Step 2: Run and see them fail**

Run: `npx vitest run src/app/session-expiry.test.ts`
Expected: FAIL. The module doesn't exist.

- [ ] **Step 3: Implement**

The listener reads `router.state.location` (pathname and search) **before** calling `logOut()`, then calls
`router.navigate(loginUrl(paths.login, returnTo), { replace: true })`. Repeated reports are filtered by Task 1's token
check, because `logOut()` clears the token. In `provider.tsx`, call `listenForSessionExpiry(router)` once at module
level.

- [ ] **Step 4: Run and see them pass**

Run: `npx vitest run src/app`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/app/session-expiry.ts src/app/session-expiry.test.ts src/app/provider.tsx
git commit -m "feat: log out and return to login when a token is rejected"
```

### Task 5: Login form and page

**Files:**

- Create: `src/features/auth/api/login-mutation.ts`, `src/features/auth/hooks/use-login.ts`,
  `src/features/auth/components/login-form-schema.ts`, `src/features/auth/components/login-form.tsx`
- Modify: `src/app/routes/login.tsx`, `src/testing/render-with-query.tsx`
- Test: `src/features/auth/components/login-form.test.tsx`, `src/app/routes/login.test.tsx`

**Interfaces:**

- Consumes: `login` from `@/lib/api-client/auth/api`, `setAccessToken` (Task 1), `safeReturnPath` and `RETURN_PARAM`
  (Task 2), `ApiError`.
- Produces:
    - `useLoginMutation()` in `api/`: a `useMutation` around `login`. It is the only importer of the API client here.
    - `useLogin(): { logIn(credentials: { username: string; password: string }): Promise<void>; isPending: boolean; error: ApiError | null }`
      in `hooks/`. On success it calls `setAccessToken(response.accessToken)`, and the refresh token is dropped.
    - `loginFormSchema` (Zod): `username` is trimmed and required, with the message "Enter your username."; `password`
      is required, with the message "Enter your password." It is not trimmed.
    - `<LoginForm onLoggedIn={() => void} />`
    - `renderWithQuery(ui: ReactElement)` in `src/testing/render-with-query.tsx`, which uses the same test client as
      `renderHookWithQuery`.

- [ ] **Step 1: Write the failing tests**

`login-form.test.tsx` stubs `fetch` like `api.test.ts`:

- `'empty fields show messages tied to their fields'`: submit with nothing filled in. The username field has
  `aria-invalid="true"`, and its `aria-describedby` points to text "Enter your username."; the same goes for the
  password. `fetch` is not called.
- `'a wrong password shows the API message'`: a 400 with `{"message":"Invalid credentials"}` shows a `role="alert"`
  with "Invalid credentials". `onLoggedIn` is not called, and there's no token.
- `'a successful login stores the token and calls onLoggedIn'`: a 200 with `accessToken: 'abc'` and
  `refreshToken: 'r'`. `getAccessToken()` is `'abc'`, `onLoggedIn` is called once, and `sessionStorage` contains no
  `'r'`.
- `'a second submit while pending sends one request'`: `fetch` never resolves. Submit twice, and expect
  `fetch` to have been called once and the submit button to be disabled.
- `'the fields are labelled and the demo credentials are shown'`: `getByLabelText('Username')`,
  `getByLabelText('Password')` (`type="password"`), and text containing `emilys` and `emilyspass`.

`login.test.tsx` uses a memory router with `routes`:

- `'logging in returns to from'`: start at `/login?from=%2Fproducts%2Fnew`, fill in and submit, answer 200, and expect
  the pathname `/products/new`.
- `'logging in with an unsafe from goes to /'`: `from=%2F%2Fevil.example` gives `/`.

- [ ] **Step 2: Run and see them fail**

Run: `npx vitest run src/features/auth src/app/routes`
Expected: FAIL. The components and hooks don't exist.

- [ ] **Step 3: Implement**

The form is uncontrolled. On submit it runs `loginFormSchema.safeParse` on the `FormData`, shows the field errors, or
awaits `logIn` and then calls `onLoggedIn`. The submit button is disabled while `isPending`, and the handler also
returns early if a submit is already in flight (a ref, set synchronously). The page `login.tsx` renders an `h1`
"Log in" and `<LoginForm>`. Its `onLoggedIn` navigates with
`safeReturnPath(searchParams.get(RETURN_PARAM), paths.products)` and `{ replace: true }`. A route may import
`features/auth/hooks`, `components` and `model`, but not `api`.

- [ ] **Step 4: Run and see them pass**

Run: `npx vitest run && npx eslint . && npx tsc -b`
Expected: PASS, with no boundary errors.

- [ ] **Step 5: Commit**

```bash
git add src/features/auth src/app/routes/login.tsx src/app/routes/login.test.tsx src/testing/render-with-query.tsx
git commit -m "feat: add the login form and page"
```

### Task 6: Log out button

**Files:**

- Modify: `src/components/layouts/app-shell.tsx` (an optional `actions?: ReactNode`, rendered in the header after the
  nav), `src/app/app-layout.tsx`
- Test: `src/app/app-layout.test.tsx`

**Interfaces:**

- Consumes: `logOut` from `./log-out`, `paths`.

- [ ] **Step 1: Write the failing test**

`'Log out clears the session and goes to /login'`: memory router at `/` with a token. Click the button with the name
"Log out". Expect the pathname `/login`, no `from`, `getAccessToken()` null, and `sessionStorage` empty.

- [ ] **Step 2: Run and see it fail**

Run: `npx vitest run src/app/app-layout.test.tsx`
Expected: FAIL. There's no button.

- [ ] **Step 3: Implement**

`AppLayout` passes `<button type="button" onClick={...}>Log out</button>` as `actions`. The handler calls `logOut()`,
then `navigate(paths.login, { replace: true })`.

- [ ] **Step 4: Run and see it pass**

Run: `npx vitest run src/app`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/layouts/app-shell.tsx src/app/app-layout.tsx src/app/app-layout.test.tsx
git commit -m "feat: add a log out button to the header"
```

### Task 7: README

**Files:**

- Modify: `README.md`

- [ ] **Step 1: Add an "Authentication" section** after "Local changes", linking ADR 00008. It covers:
    - The demo credentials `emilys` / `emilyspass`, which are also shown on the login page.
    - Where the token is stored (`sessionStorage`, key `catalog.accessToken`) and what that means: a refresh keeps the
      user logged in, closing the tab logs them out, and a new tab asks them to log in.
    - The trade-off: page scripts can read the token, so an injected script could use it elsewhere for up to 60
      minutes. React's escaping is what protects it, and a Content Security Policy would add more. No browser-side
      storage stops an injected script from sending requests while the page is open.
    - No refresh token: after 60 minutes the next request gets a 401, which logs the user out, clears the cache and the
      local changes, and returns them to `/login`, then to the same page.
    - The return address must be a path inside the app.
- [ ] **Step 2: Add an "Improvements for later" section** (or add to it, if one exists by then) with a backend-for-frontend:
      a same-origin server keeps the tokens in `HttpOnly; Secure; SameSite=Strict` cookies, so page scripts never see
      them. It would use the refresh token, even if it handled only authentication: it keeps the 30-day refresh token in
      the cookie and gives the page only short-lived access tokens.
- [ ] **Step 3: Check the formatting and commit**

```bash
npx prettier --write README.md
git add README.md
git commit -m "docs: describe login and token storage in the README"
```

- [ ] **Step 4: Check it by hand** with `npm run dev`. Log in, open `/?q=phone&page=2`, and refresh: you stay on it.
      Close the tab, open the app again, and you're asked to log in. Edit `catalog.accessToken` in DevTools to `x` and
      refresh the list: you land on `/login?from=...`, and logging in returns you there.
