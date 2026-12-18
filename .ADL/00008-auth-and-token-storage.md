---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-18 # when the record was last updated
decision-makers: pawel
---

# 00008. Keep the access token in sessionStorage, with no refresh token

## Context and Problem Statement

The API client adds `Authorization: Bearer <token>` to every request ([ADR 00005](00005-api-client.md)), and it calls
the `/auth/products` routes, which return 401 without a valid token. For now the token lives in a module variable in
`src/lib/auth.ts`, with a comment saying it's temporary until this record is written. The login check in
`src/app/router.tsx` is a TODO for the same reason ([ADR 00004](00004-routing-library.md)), and `/login` is still a
placeholder.

Where should the browser app keep the access token, what does a page refresh or an expired token do to the user, and is
a refresh token used?

## Requirements

From the brief:

- "Authenticate with POST /auth/login." "On success, store the access token and redirect to the product catalog."
- "Attach the access token to product and category requests", as `Authorization: Bearer <token>`.
- "Document your token-storage choice and its trade-offs." "Refresh-token support is optional."
- Filters, sorting and pagination are restored "after navigation or a refresh".
- Local product changes "do not need to survive a full page refresh".
- Demo credentials `emilys` / `emilyspass`.

From earlier records:

- Every route except `/login` needs a logged-in user. Visitors who aren't logged in go to `/login`, then back to the
  page they asked for ([ADR 00001](00001-react-build-tool.md), [ADR 00004](00004-routing-library.md)).
- The login check is a React Router `middleware` on the parent of the private routes. The return address must be a path
  inside the app, so a crafted link can't send users to another site (ADR 00004).
- The token store is `src/lib/auth.ts`. The login form and request belong to an `auth` feature
  ([ADR 00002](00002-application-architecture-and-directory-structure.md)).
- The client reads the token from `lib/auth.ts` and reports a 401 as an `ApiError` with status 401. What happens next
  belongs here (ADR 00005, open question 4).
- Logging out clears the token, the query cache and the local changes (`src/app/log-out.ts`).

From the decision-maker (2026-12-18):

- Consider a proxy or backend-for-frontend (BFF), so the token can be kept in cookies.
- Lay out the general options for storing tokens in a web app.
- A page refresh keeps the user logged in, but only in the current tab. Closing the tab logs them out, and a new tab
  asks them to log in. This is firm.

Inferred, not stated:

- _(inferred)_ Reviewers run the app with `npm install` and `npm run dev`, and click through it, refreshing pages along
  the way. Nothing in the brief asks for a deployment.
- _(inferred)_ An expired or rejected token should send the user to log in again, not leave the app showing errors.

## Open Questions

1. **Should a page refresh keep the user logged in?** Options 2, 3 and 5 keep them logged in, and option 1 sends them
   through `/login` and back to the same URL.
   _Answer (2026-12-18): yes, in the current tab only. Closing the tab logs the user out, and a new tab asks them to log
   in. This rules out option 1, and option 3, which keeps the user logged in across tabs and restarts._
2. **Will the app be deployed, or only run locally?** It matters only for option 5: Vite middleware works in `dev` and
   `preview`, and a deployment needs a server of our own.
   _Answer (2026-12-18): no longer matters. Being logged in only in the current tab is a firm requirement. A BFF's
   cookie belongs to the whole browser, so every tab would be logged in, and option 5 is ruled out. It goes in the
   README as an improvement for later._
3. **When the token expires, should the session's local changes be kept?** `logOut()` clears them today. After a forced
   re-login, the same user might expect their edits to still be there. The recommendation proposed clearing only the
   token on expiry, and everything on an explicit logout.
   _Answer (2026-12-18): no. An expired or rejected token works like logging out: it clears the token, the query cache
   and the local changes, through the same `logOut()`. This keeps one code path, and the edits made before the token
   expired are lost._
4. **Do DummyJSON's own cookies reach it from `localhost`?** Not checked in a browser. The `Set-Cookie` headers have no
   `SameSite` attribute, and MDN says "some browsers use `Lax` as the default" in that case. A `Lax` cookie isn't sent
   on a cross-site `fetch`, and many browsers block third-party cookies anyway. Either way, the brief asks for the
   Bearer header, so the app can't rely on these cookies alone.
5. **Should an expired token be refreshed silently, so the user stays logged in?** Added on 2026-12-18. The choices were
   A, keep the refresh token in sessionStorage too and refresh on a 401. B, no refresh. C, no refresh, but ask for a
   longer token with `expiresInMins`. The recommendation was C.
   _Answer (2026-12-18): B, no refresh. The user logs in again every 60 minutes, and, by question 3, loses the
   session's local changes. The refresh token belongs in the BFF version, which is planned for later (see the note under
   "Decision Outcome")._

## Considered Options

- **1. Memory only.** The token is kept in the module variable it uses now.
- **2. sessionStorage.** The module variable is backed by `sessionStorage`.
- **3. localStorage.** The module variable is backed by `localStorage`.
- **4. Access token in memory, refresh token in Web Storage.** After a reload, the app quietly asks for a new access token.
- **5. A BFF with HttpOnly cookies.** A same-origin `/api` server holds the tokens, and the browser never sees them.
    - **5a.** It's Vite middleware (`configureServer` and `configurePreviewServer`), so it runs in `dev` and `preview`.
    - **5b.** It's a small separate Node server that serves the built app and `/api`.

Ruled out early:

- **IndexedDB.** Page scripts can read it just like `localStorage`, and it's async and harder to use. It doesn't help.
- **A cookie set by JavaScript.** Page scripts can read it, it isn't sent to DummyJSON (another site), and it adds a
  CSRF risk. It's worse than option 3.
- **DummyJSON's own cookies, with `credentials: 'include'`.** They probably aren't sent from `localhost` (open
  question 4), and the brief asks for the Bearer header.
- **A service worker that holds the token** and adds the header. It hides the token from the page, but it's a lot of
  machinery for a small app, and injected scripts can still send requests through it.

### Facts that shape the choice

Checked against the live API on 2026-12-18:

| Fact                                                                   | Result                                                                |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Fields of `POST /auth/login`                                           | `accessToken`, `refreshToken`, and the user's id, name, email, image  |
| Cookies set by the login                                               | `accessToken` and `refreshToken`, `HttpOnly; Secure`, no `SameSite`   |
| Lifetime of the access token                                           | `expiresInMins`, default 60. A request for 30 gave a 30-minute token. |
| Lifetime of the refresh token                                          | 30 days, even when `expiresInMins` is 30                              |
| `GET /auth/products/1` with only the cookie, only the header, neither  | 200, 200, 401                                                         |
| `POST /auth/refresh` with the refresh token in the cookie, in the body | 200, 200                                                              |

What the storage choice can and can't do. The IETF draft on browser-based apps (draft 27, 2026-07-06) says malicious
JavaScript "has the same privileges as the legitimate application code", and that "there are no practical security
mechanisms for frontend applications that counter this attack scenario." So no browser-side option stops an injected
script from sending requests while the page is open. They differ in whether the script can **take the token away** and
use it later, and in **how long** that token stays valid. Only a BFF keeps the tokens out of the browser: "there are
simply no tokens to be stolen."

|                                  | 1. Memory             | 2. sessionStorage     | 3. localStorage                                  | 4. Memory + refresh token     | 5. BFF                                                        |
| -------------------------------- | --------------------- | --------------------- | ------------------------------------------------ | ----------------------------- | ------------------------------------------------------------- |
| Survives a refresh               | No                    | Yes                   | Yes                                              | Yes, after a refresh call     | Yes                                                           |
| New tab                          | New login             | New login (see below) | Already logged in                                | Depends on storage            | Already logged in                                             |
| Closing the tab                  | Logs out              | Logs out              | Stays logged in                                  | Depends on storage            | Until the cookie expires                                      |
| Can a page script read the token | Not directly          | Yes                   | Yes                                              | Yes, the refresh token        | No                                                            |
| How long a stolen token works    | Up to `expiresInMins` | Up to `expiresInMins` | Up to `expiresInMins`                            | **30 days**                   | Nothing to steal                                              |
| New code (estimate)              | None                  | About 10 lines        | About 10 lines, plus syncing logout between tabs | Refresh call, retry after 401 | A server, a cookie-based login check, CSRF rules, logout call |
| Changes `request.ts`             | No                    | No                    | No                                               | Yes, retry after a refresh    | Yes, calls `/api`, no header                                  |

MDN on `sessionStorage`: it's "partitioned by both origin and browser tabs", it "survives over page reloads", and
"closing the tab/window ends the session." A page opened from another one, with an opener, starts with a copy.

## Recommendation

**Option 2, sessionStorage, with no refresh token.** Name option 5 in the README as the improvement to make next.

- **It fits how the app will be used.** Reviewers refresh pages to check that filters stay in the URL. With option 1,
  every refresh goes through the login page. It comes back to the same URL, but it looks broken.
- **The exposure is short and limited to one tab.** A stolen token works for up to an hour, and closing the tab logs
  the user out. OWASP's HTML5 cheat sheet says to "use the object sessionStorage instead of localStorage if persistent
  storage is not needed", and nothing here needs it to persist.
- **It's small and easy to explain.** `lib/auth.ts` keeps its API, and `request.ts` doesn't change.
- **No refresh token.** It lasts 30 days, so keeping it in Web Storage (option 4) would hand an injected script a much
  more valuable token than the access token. The brief marks refresh as optional.
- **Option 5 is the stronger design, and it's the one to name in the README.** The IETF draft "strongly recommends" it
  for business applications. It's left out for now because it adds a server to a frontend take-home, changes the login
  check, request client and logout, and, as 5a, works only on a developer's machine.

Proposed setup:

```text
src/lib/auth.ts                       getAccessToken / setAccessToken, backed by sessionStorage
                                      (a module variable as the fast path, the storage key kept in one place)
src/features/auth/api/                the login mutation, which saves the token
src/features/auth/components/         the login form (ADR 00006)
src/app/router.tsx                    middleware: no token → redirect to /login?from=<path inside the app>
src/app/log-out.ts                    unchanged: clears the token, the query cache and the local changes
```

- The login keeps DummyJSON's default lifetime of 60 minutes and doesn't send `expiresInMins`.
- After login, the app goes to the `from` address if it's a path inside the app (starts with a single `/`), and to `/`
  otherwise.
- A 401 from any request calls `logOut()`, which clears the token, the query cache and the local changes, and redirects
  to `/login?from=<current path and query>`. Where this lives (the query client's error handler or the middleware) is
  left to the plan.
- The refresh token in the login response is ignored, not stored.
- The README states the trade-off: page scripts can read a token in sessionStorage, and React's escaping plus a
  Content Security Policy are what protect it.

## Decision Outcome

Chosen option: "2. sessionStorage", with no refresh token and the proposed setup above, because for this app a refresh
has to keep the user logged in, and only in the current tab. Of the options, only sessionStorage does both. The BFF
(option 5) goes in the README as an improvement for later.

(The decision-maker chose it on 2026-12-18, with two more choices. An expired token works like logging out and clears
the local changes, so there's one code path (open question 3). And there's no silent refresh, so the user logs in again
when the token expires (open question 5).)

> **Note for the README (2026-12-18):** a BFF is the improvement for later, and it would use the refresh token, even if
> it handled only authentication. In that version, the BFF would keep the refresh token in an `HttpOnly` cookie, where
> page scripts can't read it. It would serve the login, refresh and logout calls, and give the page only short-lived
> access tokens. That removes both reasons the refresh token was turned down here: page scripts could read it, and it
> lasts 30 days.

### Consequences

- Good, because refreshing a filtered URL keeps the user on it, logged in.
- Good, because closing the tab ends the session, and no token is left on disk afterwards.
- Good, because `lib/auth.ts` keeps its API and `request.ts` doesn't change.
- Bad, because page scripts can read the token and use it elsewhere for up to 60 minutes. The README has to say so,
  along with what protects it (React's escaping, and a Content Security Policy).
- Bad, because a new tab, or a link opened without an opener, asks the user to log in again.
- Bad, because without a refresh token, the user has to log in again every 60 minutes, and the session's local changes
  are lost when that happens.
- Neutral, because an expired token, a rejected token and the logout button all go through `logOut()`, so there's one
  way to end a session.

### Confirmation

- A test that logging in saves the token, and that a request after a simulated reload still carries it.
- A test that a visitor without a token is sent to `/login?from=...` and comes back to the same URL, query included.
- A test that a `from` address outside the app (`//evil.example`, `https://...`) goes to `/` instead.
- A test that a 401 clears the token, the query cache and the local changes, and sends the user to `/login?from=...`.
- A test that no refresh request is sent after a 401.
- A test that logging out removes the token from `sessionStorage`.
- Checked by hand in a browser: refreshing `/?q=phone&page=2` stays on that page while logged in.

## Pros and Cons of the Options

### 1. Memory only

- Good, because it's already written, and page scripts can't read the token from storage.
- Good, because closing or refreshing the tab ends the session.
- Bad, because every refresh and every new tab means logging in again.
- Bad, because an injected script can still intercept `fetch` and copy the header, so the gain over option 2 is small.

### 2. sessionStorage

- Good, because a refresh keeps the user logged in, so the URL filters can be checked without logging in again.
- Good, because closing the tab ends the session, and other tabs don't share it.
- Good, because OWASP prefers it to `localStorage` when the data doesn't need to persist.
- Bad, because page scripts can read it and take the token away, until it expires.
- Bad, because a new tab opened without an opener needs a new login.

### 3. localStorage

- Good, because the user stays logged in across tabs and browser restarts.
- Bad, because the token stays on disk the longest, and OWASP says not to keep session identifiers there.
- Bad, because logging out in one tab has to be passed to the others with the `storage` event.

### 4. Access token in memory, refresh token in Web Storage

- Good, because the short-lived access token is never in storage.
- Bad, because the refresh token is in storage instead, and it lasts 30 days. An injected script gets the more valuable
  token.
- Bad, because it adds a refresh call on load and a retry after a 401.

### 5. A BFF with HttpOnly cookies

- Good, because the browser never sees a token, so an injected script has nothing to take away.
- Good, because the BFF still sends `Authorization: Bearer` to DummyJSON, as the brief asks, and can refresh the token
  without the page knowing.
- Good, because it's what the IETF draft recommends for business applications.
- Bad, because it needs CSRF protection (`SameSite=Strict`, same origin) and a logout call to clear the cookies.
- Bad, because the login check can't read the token anymore and has to ask the BFF, for example with `/auth/me`.
- Bad, because `request.ts`, the test fake and the setup in the README all change.
- 5a: Good, because `npm run dev` stays the only command. Bad, because it exists only on a developer's machine.
- 5b: Good, because it can be deployed. Bad, because it adds a second runtime, its own tests and more code to review.

## More Information

Sources read on 2026-12-18:

- DummyJSON [Auth docs](https://dummyjson.com/docs/auth): login fields, `expiresInMins` "defaults to 60", "Tokens are
  returned in the response and set as cookies", `/auth/refresh` takes `refreshToken` in the body or a cookie, and
  `/auth/me` returns the current user.
- The live API, as in "Facts that shape the choice". The token lifetimes come from the `iat` and `exp` claims.
- OWASP [HTML5 Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html),
  "Local Storage": "Do not store session identifiers in local storage", and "use the object sessionStorage instead of
  localStorage if persistent storage is not needed."
- OWASP [JSON Web Token Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html).
  The Java version of it redirects here. The current page has no advice on storing tokens in the browser.
- IETF [OAuth 2.0 for Browser-Based Applications](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps),
  draft 27, 2026-07-06: section 6.1 (BFF: `HttpOnly`, `Secure`, `SameSite=Strict` cookies, "strongly recommended for
  business applications") and section 5.1.3 (no frontend mechanism counters malicious JavaScript). The page says the
  draft was published as RFC 10017. **The RFC itself wasn't read**, and the parts of section 8 on in-browser storage were
  read only as a summary.
- MDN [Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie): without `SameSite`,
  "some browsers use `Lax`", and `Secure` cookies are allowed on `localhost`.
- MDN [Window.sessionStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage): partitioned by
  origin and tab, survives reloads, cleared when the tab closes, copied for pages with an opener.
- Vite [server options](https://vite.dev/config/server-options) and [preview options](https://vite.dev/config/preview-options)
  (docs for 8.4.2): `server.proxy` and `preview.proxy`, which defaults to `server.proxy`.

Not verified:

- Whether DummyJSON's cookies are sent from `localhost` in current browsers (open question 4).
- What happens to `sessionStorage` when a tab is duplicated. MDN doesn't say.
- The line counts in the comparison table are estimates. Nothing was built for this record.

Related: [ADR 00002](00002-application-architecture-and-directory-structure.md) (where the token store and the auth
feature live), [ADR 00004](00004-routing-library.md) (the login check as `middleware`),
[ADR 00005](00005-api-client.md) (the client reads the token and reports a 401), and
[ADR 00007](00007-data-layer.md) (the query cache and local changes that logging out clears).
