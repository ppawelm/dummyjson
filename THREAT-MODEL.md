# Threat model: React Product Catalog

<!-- threat-model-format: 1 -->

DRAFT: written by an agent from the code and the README. The owner has not read it yet. Entries marked `(assumed)`
are guesses that the owner should confirm or correct.

## System

A single-page React 19 app, built with Vite into static files, that manages DummyJSON's product catalog from the
browser. It has no backend of its own: the browser calls the API at `VITE_API_BASE_URL` (DummyJSON) directly, with a
bearer token that the user gets from `POST /auth/login`. Writes are simulated by DummyJSON and kept locally for the tab.
Served by a static host or `vite preview` (assumed), with no security headers set by the app (assumed: none from the
host either). Tests (`*.test.*`, `src/testing/**`), stories (`*.stories.tsx`, `.storybook/**`), `docs/**` and `.ADL/**`
do not ship.

## Principals

- P1 Remote party: another website or the sender of a link. Controls: the URL that the user opens (path, query
  parameters such as `from`, `reason`, `q`, `category`, `page`), and the opener of a tab (`window.open`). Trusted for:
  nothing.
- P2 DummyJSON API: Controls: every response body, status and error message, including product titles, descriptions,
  categories, image and thumbnail URLs. Trusted for: authentication and the catalog data (assumed: a third party that
  the app trusts for data but not for code).
- P3 Next person in the same tab: someone who uses the browser tab after the signed-in user signed out or the session
  expired (shared device). Controls: the tab's history (Back, Forward). Trusted for: nothing of the previous session.
- P4 Signed-in user: Controls: the login form, the product form (title, price, description, category, image URLs), the
  filters. Trusted for: reading and changing the catalog in their own tab.
- P5 Developer: Controls: `.env`, the build and tool configuration, the dependencies. Trusted for: everything.

## Assets

- A1 Access token: in `sessionStorage` under `catalog.accessToken`, valid up to 60 minutes. Whoever holds it acts as the
  user at DummyJSON.
- A2 Credentials: the username and password typed on `/login`.
- A3 Session data: the user's first name, this tab's local product changes, and values typed in a product form that are
  kept in the history entry's state.

## Wanted

- W1 Script runs in the app's origin from data that P1 or P2 controls (URL, query parameters, history state, product
  fields, image URLs, error messages), so that it can read A1. Where: S1, S2, S3. Why: the token is readable by any
  script on the page. (assumed)
- W2 A link or history state sends the user to another origin or to a `javascript:` URL after login or through "Back to
  products". Where: S1. Why: phishing for A2 on a page that looks like the app. (assumed)
- W3 The token is sent to an origin other than `VITE_API_BASE_URL`, or written anywhere other than `sessionStorage` and
  the module variable (URL, logs, `localStorage`, history state). Where: S2. (assumed)
- W4 A product page or a product or category request runs without a token, or a session outlives sign-out or a 401:
  the token, the cached data, the local changes or a toast's action stay usable. Where: S1, S2, S4. (assumed)
- W5 P3 sees data of the previous session beyond what the README states as a trade-off. Where: S1, S4. (assumed)

## Not wanted

- N1 Keeping the access token in `sessionStorage`, readable by a script on the page, as such. Reason: accepted risk;
  a defect that gets a script onto the page is wanted (W1). Source: README "Token storage", `.ADL/00008-auth-and-token-storage.md`.
- N2 After the session expired during a save, the next person who signs in in the same tab gets the typed form values,
  and values brought back by "Try again" stay in their history entry after sign-out. Reason: accepted risk. Source:
  README "The way back to the list".
- N3 Authorization, persistence and rate limits of DummyJSON itself. Reason: third-party service, out of scope.
- N4 Defects in tests, stories, `src/testing/**`, `docs/**` and `.ADL/**`. Reason: does not ship.

## Validation

- V1 A finding names the input (URL, query parameter, history state, API response field, form field), the principal
  that controls it, and the code path from where it enters to the sink.
- V2 A finding that uses an API response names the field and shows that the value passes the Zod schema in
  `src/lib/api-client/*/schemas.ts`.
- V3 Behaviour can be checked with `npm test` (Vitest, jsdom, and a fake DummyJSON in `src/testing/fake-dummyjson.ts`
  through MSW), without a network.

## Surfaces

### S1 Routing, login and navigation state

- paths: `src/app/router.tsx`, `src/app/session/**`, `src/app/navigation/**`, `src/app/routes/**`, `src/app/layouts/**`, `src/features/auth/**`, `src/config/paths.ts`
- reached by: P1, P3, P4
- input: the URL path and query (`from`, `reason`, list filters), the history entry's state (`from`, `values`)
- invariants:
    - I1 The page to return to after login is a path inside the app. Enforced: `src/features/auth/model/return-path.ts` `safeReturnPath`, used by `src/app/routes/login.tsx` `goBack` and `src/app/session/auth-middleware.ts` `skipLoginWhenLoggedIn`.
    - I2 The "back to the list" address taken from history state leads only to the product list. Enforced: `src/app/navigation/use-list-href.ts` `toListHref`.
    - I3 Every product route checks for a token before it loads. Enforced: `src/app/router.tsx` `requireLogin` (`src/app/session/auth-middleware.ts`).
    - I4 Typed values read from history state are checked for shape before use. Enforced: `src/app/navigation/use-product-form-navigation.ts` `stateSchema`.
- sinks: `navigate()` targets, link `href`s, form default values

### S2 API client and token

- paths: `src/lib/**`, `src/features/auth/api/**`, `src/features/products/api/**`
- reached by: P2, P4
- input: response bodies, statuses and error messages; the login credentials
- invariants:
    - I5 Requests go only to `VITE_API_BASE_URL` followed by a path that the app builds. Enforced: `src/lib/api-client/request.ts` `BASE_URL`, `send`.
    - I6 No request that needs a token is sent without one. Enforced: `src/lib/api-client/request.ts` `request` (`needsToken`).
    - I7 A 401 for the current token ends the session once; a 401 for an older token is ignored. Enforced: `src/lib/auth.ts` `reportUnauthorized`, `src/app/session/session-expiry.ts` `listenForSessionExpiry`.
    - I8 Every response body is parsed by a Zod schema before use. Enforced: `src/lib/api-client/request.ts` `request`, `src/lib/api-client/*/schemas.ts`.
    - I14 A huge product `total` can't make the app freeze: the page schema accepts only a whole number from 0 to 1,000,000, and the page numbers are built in constant time. Enforced: `src/lib/api-client/products/schemas.ts` `productPageSchema`, `src/components/ui/pagination/get-page-numbers.ts` `getPageNumbers`. Added after finding 1 of `docs/security/2026-12-20-security-audit.md`.
- sinks: `fetch` with the `Authorization` header, `sessionStorage`

### S3 Product display and forms

- paths: `src/features/products/**`, `src/components/**`
- reached by: P1 (list query parameters), P2 (product data), P4 (form input)
- input: product fields and image URLs from the API or the form, filter values from the URL
- invariants:
    - I9 Image addresses typed in the form are absolute `http://` or `https://` URLs. Enforced: `src/features/products/components/product-form/product-form-schema.ts` `isFullAddress`.
    - I10 Product text is rendered as text through JSX; no raw HTML is inserted. Enforced: React's escaping; `src` has no `dangerouslySetInnerHTML`.
    - I11 A product id from the URL is a whole number or "not found". Enforced: `src/features/products/model/product-id.ts` `toProductId`.
- sinks: `<img src>` (`src/components/ui/thumbnail/thumbnail.tsx`, `src/features/products/components/image-gallery/image-gallery.tsx`), link `href`s built with `generatePath`, toasts

### S4 Session-local state

- paths: `src/features/products/stores/**`, `src/features/products/model/local-changes.ts`, `src/lib/query-client.ts`, `src/components/ui/toast/**`
- reached by: P3, P4
- input: the products that P4 created, edited or deleted in this tab
- invariants:
    - I12 Signing out, by hand or after a 401, clears the token and the name, every cached response, the local changes and the open toasts. Enforced: `src/app/session/log-out.ts` `logOut`.
- sinks: the in-memory query cache and local-changes store

### S5 Build and developer tooling

- paths: `vite.config.ts`, `index.html`, `.env.example`, `.storybook/**`, `.mcp.json`, `.husky/**`, `package.json`, `package-lock.json`
- reached by: P5; P1 only if a dev server is reachable from another machine (assumed: it is not)
- input: environment variables, dependency versions, tool configuration
- invariants:
    - I13 Only variables that start with `VITE_` reach the bundle, and `.env.example` holds no secret. Enforced: Vite's default `envPrefix`, `.env.example`.
- sinks: the built bundle in `dist/`, the dev servers on ports 5173, 6006 (Storybook with `@storybook/addon-mcp`) and 9999

## Global invariants

- G1 The app talks to one API origin, set at build time. Enforced: `src/lib/api-client/request.ts` `BASE_URL`.
