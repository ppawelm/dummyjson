# React Product Catalog

A product catalog built with React 19 and TypeScript on top of the [DummyJSON](https://dummyjson.com) REST API. You can
search, filter and sort products, look at one, and create, edit and delete them.

## A note on how this was built

My goal was also to show how I work: every architecture and technology decision is recorded as an ADR in [`.ADL/`](.ADL),
and the features were built with spec-driven development using [Superpowers](https://github.com/obra/superpowers). The
design specs are in [`docs/superpowers/specs/`](docs/superpowers/specs) and the implementation plans in
[`docs/superpowers/plans/`](docs/superpowers/plans).

The tests were written test-first (TDD), the way Superpowers works. By the time I submitted, I hadn't read through all
of them. Normally I would review each feature's tests, and spend more time on that part of the app, before moving on to
the next one. They all pass, but some may be redundant or test details rather than behavior.

## Design in Figma

The UI was designed in the Figma file [dummyjson](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc) before it was
coded. Each component in `src/components` and `src/features/*/components` matches its Figma component: the same name,
variants, slots, colors, spacing and states. Its pages:

- [Sketches](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=0-1): the first wireframes of the pages
- [Architecture](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=16-2): the options compared in
  [ADR 00002](.ADL/00002-application-architecture-and-directory-structure.md)
- [Foundations](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=64-2): colors, spacing, corners and
  [text styles](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=64-96)
- Components: [basics](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=70-2),
  [forms](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-447),
  [feedback](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-449),
  [page parts](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-451),
  [table](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=133-706),
  [product parts](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-453) and
  [auth parts](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=163-2)
- Pages, each in its states at desktop and phone size:
  [login](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=166-2),
  [products](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=209-2),
  [product form](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=259-2),
  [product details](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=286-2) and
  [not found](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=277-5149)

## Setup

You need Node.js 22.22.2 or later in version 22, 24.15 or later in version 24, or 26 and up. npm comes with it. In the
project's folder:

1. Install the dependencies: `npm ci`
2. Start the app: `npm run dev`
3. Open http://localhost:5173 and sign in with username `emilys` and password `emilyspass`.

The app needs an internet connection, because it calls DummyJSON directly. The tests don't: they use a fake API.

The API's address is in `.env`, which is committed because it holds nothing secret. To use another address on your
machine, set `VITE_API_BASE_URL` in `.env.local`, which Git ignores.

### Commands

| Command                   | What it does                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------- |
| `npm ci`                  | Installs the exact versions from `package-lock.json`                                |
| `npm run dev`             | Starts the app on port 5173                                                         |
| `npm test`                | Runs the component and integration tests in Vitest, with jsdom and a fake API (MSW) |
| `npm run lint`            | Runs ESLint, which also checks the import rules between folders                     |
| `npm run format`          | Formats the files with Prettier                                                     |
| `npm run format:check`    | Checks the formatting without changing files                                        |
| `npm run build`           | Checks the types and builds the app in `dist/`                                      |
| `npm run preview`         | Serves that build                                                                   |
| `npm run analyze`         | Builds the app and shows what's in the bundle, on port 9999                         |
| `npm run storybook`       | Opens Storybook, with docs and accessibility checks, on port 6006                   |
| `npm run build-storybook` | Builds it as a static site in `storybook-static/`                                   |

Each commit runs lint, the format check and the tests first.

`npm run analyze` uses Vite DevTools. Click the orange Rolldown icon, then the build. "Assets" and "Packages" have a
treemap of the sizes. Stop it with Ctrl+C.

The build uses React Compiler, which memoizes components and hooks, so the code needs no `memo` and only a few `useMemo` and
`useCallback` calls. The measurements and the reasons are in [ADR 00017](.ADL/00017-react-compiler.md).

## Project structure

The folders follow Bulletproof React ([ADR 00002](.ADL/00002-application-architecture-and-directory-structure.md)).
ESLint fails on an import that breaks the rules below ([ADR 00003](.ADL/00003-architecture-linter.md)).

- `src/app` puts the features together: the router, the providers, the frames around the pages, the session (the login
  check, signing out, an expired session) and one lazily loaded file per route.
- `src/features/auth` and `src/features/products` each have `api/` (the requests, through TanStack Query), `hooks/` (what
  pages and components use), `model/` (plain TypeScript, with no npm packages) and `components/`. Products also has
  `stores/`, for the local changes. A feature doesn't import another feature, and pages and components use `hooks/`, never
  `api/` or `stores/`.
- `src/components` holds the shared `ui` and `layouts` components. They know nothing about products or data.
- `src/lib` holds the API client, the token and the query client. Only a feature's `api/` may use the API client.
- `src/config` holds the paths and other constants, and `src/testing` the fake API and render helpers, for tests only.

The data flows one way: `api/` fetches, `hooks/` combine the result with the local changes using the functions in
`model/`, and the pages read only the hooks.

## Tests

- The tests use Vitest and Testing Library in jsdom. Each test file sits next to the code it tests.
- No test reaches the network. The app's own `fetch` calls go to MSW, which answers them with a fake DummyJSON
  (`src/testing/fake-dummyjson.ts`) that searches, filters, sorts and pages like the real one. The fake is one MSW
  handler, `fake.handler`. A test can make a request fail, or hold its answer back. A request that no handler answers
  fails the test.
- The unit tests of the API client, the login form and the session expiry check the `fetch` call itself, such as its
  body or how many were made, so they replace `fetch` with a mock instead.
- The tests in `src/app/routes` render the whole app and use it the way a person would. The other tests cover one
  component, hook or function.
- **The test the assignment requires** is in `src/app/routes/products.test.tsx`: "required by the assignment: an edited
  product that no longer matches leaves the list, also after a refetch". The same scenario is tested on the hook too, in
  `src/features/products/hooks/product-writes.test.tsx`.
- Storybook shows each component in its states, with an accessibility check (axe) for every story.

## Key assumptions

The assignment leaves these points open. Each one changes what a user sees or how the app loads data.

- **The local changes make up for DummyJSON, and a real app wouldn't need them.** DummyJSON answers writes but saves
  nothing, so the app keeps its own record of them ([Local changes](#local-changes)), and filters, sorts and pages in
  the browser whenever DummyJSON can't ([How the list loads](#how-the-list-loads)). The assignment asks for that. With
  an API that saves:
    - the server would search, filter, sort and page in one request, and return one page and the total;
    - a write would update the cache from the server's answer, or mark the lists to load again, so the local changes
      store and the negative ids would go away;
    - changes would be shared between tabs and people, and survive a refresh, so freshness and two people editing one
      product would start to matter.

    If the API can't save, as here, the usual answer is a server of our own that copies the catalog into its own
    database, takes the writes, and does the filtering. Its hard part is keeping a new copy from overwriting our changes.
    The URL state, TanStack Query, the schemas and the optimistic writes would stay as they are.

- **The catalog stays small.** DummyJSON has 194 products, and the whole list is about 5 KB compressed, because the list
  asks only for the fields it shows ([ADR 00018](.ADL/00018-list-requests-select-fields.md)). That makes it fine to load
  all of them when DummyJSON can't do the filtering. With thousands of products, the price filter and the
  combined search would have to move to a server. See [How the list loads](#how-the-list-loads).
- **A title matches if it contains the search text**, in upper or lower case. The text is searched as one piece, so
  `red shirt` doesn't find "Shirt, red".
- **Price limits are inclusive.** From 5 to 10 includes products that cost exactly $5 or $10.
- **"The same query" means the same request to DummyJSON.** The first price range loads the full list. Changing the range
  after that sends no request while that list is fresh. See [Freshness](#freshness).
- **"The current session" ends with a page refresh or with signing out.** Created, edited and deleted products are then
  back to what DummyJSON has, although a refresh keeps you signed in. Another tab doesn't see the changes. See
  [Local changes](#local-changes).
- **Every product page needs a login**, also for reading.
- **A product needs a title, a price above 0, a category and at least one image.** Only the description is optional. The
  assignment lists the fields but not which are required.
- **Images are web addresses.** There is no file upload.

## Products page

### The URL

The filters, the sorting and the page are in the URL, so a refresh, Back, Forward or a shared link shows the same view.

| Parameter              | Value                             | Left out means    |
| ---------------------- | --------------------------------- | ----------------- |
| `q`                    | The text to find in the title     | No search         |
| `category`             | A category's slug: `mens-shirts`  | All categories    |
| `minPrice`, `maxPrice` | A price in dollars: `5` or `9.99` | No limit          |
| `sortBy`               | `title` or `price`                | DummyJSON's order |
| `order`                | `desc`, together with `sortBy`    | Ascending         |
| `page`                 | The page, from 1                  | The first page    |
| `pageSize`             | `20` or `50` rows per page        | 10 rows per page  |

- A value that makes no sense is ignored, such as a price that isn't a number or a page size of 15. If the minimum is
  above the maximum, both are ignored. A category that doesn't exist isn't ignored: the list shows no products.
- A page past the end shows the last page, and the URL is corrected.
- Changing a filter, the sorting or the page size goes back to page 1. "Clear filters" keeps the sorting and the page
  size.
- Choosing a category, sorting, page or page size, or pressing "Clear filters", adds a step to the browser history.
  Typing doesn't.
- Opening a product or a form starts at the top of that page. Back returns to the same place in the list.

### Typing a title or a price

- What you type applies 300 ms after the last key press, so a search sends one request and not one per letter. If you
  choose a category, sorting, page or page size before that, what you typed applies right away, together with your choice.
- A price that isn't a number, or a minimum above the maximum, shows a message under the two fields. The list and the URL
  keep the last valid prices until it's fixed.

## Product details

A product's title in the list, or "View" in the table, opens its own page (`/products/:id`), with its images, category,
price, description and details, and the buttons "Edit product" and "Delete".

- **The details** are the rating, the stock, the shipping, the warranty and the returns. They come from DummyJSON and can't
  be edited. One that is missing has no row.
- **An edited product** shows the values from this session at once. Its details still come from DummyJSON, so they can load
  or fail on their own. The rest of the page works meanwhile, and "Try again" asks for them again.
- **A created product** has no details, because DummyJSON doesn't know it. A note says that it exists only in this tab.
- The page and the edit form use the same request, which is fresh for 10 seconds. The form sends none for an edited
  product. If a refetch in the background fails, the product stays, without a message.
- While the product is being saved, both buttons are blocked.
- After you confirm a delete, the list opens at once and takes this page's place in the browser history, so Back doesn't
  lead to the deleted product. An older visit to it, further back, says "Product not found".
- An address without a whole number, such as `/products/abc`, says "Product not found" and sends no request for a product.

## Product form

One form creates a product (`/products/new`) and edits one (`/products/:id/edit`).

### The fields

| Field       | Rule                                                                                           |
| ----------- | ---------------------------------------------------------------------------------------------- |
| Title       | Required                                                                                       |
| Price       | Required, a number above 0 with at most 2 decimals                                             |
| Category    | Required, one from the list. An edited product can keep a category that isn't in the list      |
| Description | Optional                                                                                       |
| Images      | At least one, each a full address with `https://` or `http://`. The first one is the thumbnail |

- The form is checked when you press the main button. After that, each message follows what you type. Spaces at the start
  and the end don't count.
- An empty image row is an error, not ignored. Fill it in, or remove it.

### Saving

- The list opens at once and already shows the change. A toast with the result follows when DummyJSON answers.
- If the save fails, the change is undone, and the toast has a "Try again" button. It opens the form again with what you
  typed, also when you have moved on to another page. This toast stays until you close it.
- The whole product is sent, not only the fields you changed, because the app's own copy needs whole products.
- A second press of the button does nothing, so one form saves once.
- If your session expires during a save, the login page opens. After you sign in, the form is back with what you typed.
- There is no warning when you leave the form with unsaved changes. They are lost.

## The way back to the list

- "Back to products", on a product's page and on the form, leads to the list you came from, with its filters, sorting and
  page. So do "Cancel", a save and a delete. It also works when you go from the list to a product and on to its form.
- A page opened from its address, or in a new tab, leads to the list without filters. So does a page that you get back to by
  signing in after your session expired, unless it's a form that was being saved.
- A refresh keeps the way back.
- After a save, the list takes the form's place in the browser history, so Back doesn't open the form again. The list
  starts at its top. If you opened the form from a product's page, Back opens that page, with the new values.
- The way back, and what you typed in a form that wasn't saved, are kept with the page's entry in the browser history. The
  reasons are in [ADR 00016](.ADL/00016-product-form-navigation-state.md).
- If the session expired during a save, the next person who signs in, in the same tab, gets the form with the typed
  values, also if it's someone else. The values that "Try again" brought back stay in their entry after you sign out
  too: the next person in that tab can see them with Back.

## When a page fails

- If a page crashes, or its code doesn't load, a message takes its place. The header and the toasts stay. The logo leads
  back to the list without a reload, so this session's changes are kept.
- "Reload the page" usually fixes it, but it loses those changes. The message says so.
- The login page has no header, so there the message fills the window.

## Accessibility and phones

- Below 768 px, the products table becomes a list of cards, and the filters other than the search fold behind a
  "Filters" button that shows how many are set.
- Every field has a label. On phones, some labels are hidden from view but still read by screen readers. A message
  under a field is linked to it, and the field is marked as invalid.
- Everything works with the keyboard. A dialog keeps the focus inside, closes with Escape, and gives the focus back to
  where it was.
- When a button disappears after it's pressed, such as "Try again" or "Clear filters", the focus moves to the text next
  to it first, so it isn't lost. A failed login moves the focus to its message.
- "Previous" and "Next" stay focusable on the first and last page, so the focus doesn't jump away.
- Loading, the number of results and other changes on the page are announced to screen readers.

## Bundle size

Each route is its own chunk, loaded the first time it's opened. The chunk that every page needs is 488 kB minified and
150 kB gzipped (`npm run build`, 2026-12-21). Almost all of it is libraries the first screen can't start without:

| Part of the main chunk                                     | Minified |
| ---------------------------------------------------------- | -------: |
| `react-dom`                                                |   202 kB |
| `react-router`                                             |    99 kB |
| `cn`, which merges class names, with the app's text styles |    69 kB |
| Base UI: the toasts and the tooltip provider               |    41 kB |
| TanStack Query                                             |    24 kB |
| The app's own code                                         |    16 kB |

- The tooltip itself, with its positioning, loads with the pages that show one. Only its provider is in the main chunk.
- The toasts stay in the main chunk, because signing out, which is in it, closes them. Loading the rest of them later
  would save about 16 kB.
- `cn` is large because the app's text styles need its runtime config (`cn/config`), which brings its compiler. Without
  a custom config it's 26 kB. Its `cn build` step compiles the tables at build time instead, and could bring it close to
  that. It's a new build tool, so it would need its own decision first.

`npm run analyze` shows what's in each chunk.

## Data fetching and caching

The app uses TanStack Query. The reasons are in [ADR 00007](.ADL/00007-data-layer.md).

### Freshness

- A product query response is fresh for 10 seconds (`staleTime`).
- "The same query" means the same query key. The key holds only what is sent to DummyJSON.
- The search text in the key is trimmed and lower-cased, so `Phone` and `phone ` share one entry. A search of only
  spaces is no search.
- A price range is not sent to DummyJSON, so changing it doesn't change the key and sends no request.
- Categories never go stale, so they load once per session. That's safe because DummyJSON's categories are fixed: it has
  no way to add one, and the form only offers the listed ones. With a backend where people add categories, an open tab
  would miss a new one until a refresh, so they'd need a long but finite `staleTime`, or a refetch after adding one.

### Refetching policy

- A query refetches when it has a new key, when a component mounts, when the window gets focus and when the network
  reconnects. It only does so if there is no data yet or it is older than 10 seconds.
- Window focus and reconnect refetch only the queries on screen.
- There is no polling.
- Writes don't refetch. The list is updated from the local changes instead.
- There is no Refresh button.
- No product or category request is sent without a token, so the page you leave by signing out doesn't load its data again.
- If a background refetch fails, the rows stay on screen, with a warning above them. The error state shows only when
  nothing is cached, and its retry button refetches.
- A failed read is retried at most twice, and only for network errors, 429 and 5xx. Writes are never retried.

### Cache retention

- A product query is removed from the cache 5 minutes after nothing uses it (`gcTime`).
- Categories are never removed. Every list view and the form need them, and they're one small response.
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

All three list requests send `select=title,category,price,thumbnail`, so the list gets only the fields it shows. The
details page and the forms load the whole product.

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
- While a product is being saved, its "Edit" and "Delete" buttons are blocked, in the list and on its own page.
- Deleting asks for confirmation first. The product then disappears from the list at once.
- The toast waits for DummyJSON's answer. It says that the change was made, or that it was undone because the request
  failed. After a failed create or edit, it has a "Try again" button (see "Product form"). Signing out closes the toasts,
  and no new one shows after it.
- After the first change, the list needs every product, except during a title search (see "How the list loads"). They
  start loading when the delete dialog or the product form opens, so they're usually ready by the time you confirm or
  save.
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
- The first name from the login response is kept next to it, under `catalog.userName`, and shown in the header
  on larger screens. It's cleared together with the token.
- A page refresh keeps you signed in. Closing the tab signs you out. A new tab opened on its own asks you to sign in, but
  a duplicated tab, or a page opened from this one with `window.open`, starts with a copy of the login.
- If `sessionStorage` is unavailable, the token and the name are kept in memory, so you stay signed in until the page is
  refreshed.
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
- If that happens while a product form is being saved, signing in opens the form again with what you typed. The changes
  you made earlier in the session are still lost.
- Every private page checks for a token before it opens. Without one, you're sent to `/login` and brought back
  afterwards. The page to return to must be a path inside the app, so a crafted link can't send you to another site.

## Security

- [`THREAT-MODEL.md`](THREAT-MODEL.md) lists who could attack the app, what each of them controls, and the rules the code
  keeps against them. An agent drafted it from the code, and I reviewed it.
- An automated audit of 2026-12-20 ([report](docs/security/2026-12-20-security-audit.md)) found one low-severity issue:
  a huge `total` from the API could freeze the tab, because the page numbers were built by a loop over every page. It's
  fixed: the page numbers are now built directly, and the schema accepts only a whole `total` from 0 to 1,000,000.
- The trade-off of keeping the token in `sessionStorage` is under [Token storage](#token-storage).

## Improvements for later

### The one to do first: a backend-for-frontend (BFF) for authentication

A small server on the same origin as the app would keep the tokens in `HttpOnly; Secure; SameSite=Strict` cookies, where
page scripts can't read them. An injected script would have no token to take away. The BFF would use the refresh token,
even if it handled only authentication: it would keep the 30-day refresh token in its cookie, refresh the access token
when it expires, and give the page only short-lived access tokens. Users would no longer be signed out every hour and
lose their local changes. A BFF's cookie belongs to the whole browser, so a login would no longer be limited to one tab.

It comes first because it fixes the two weaknesses a user or an attacker would notice: the token that page scripts can
read, and the sign-out every hour that throws away the local changes.

### Smaller ones after it

**A review of the tests.** The tests were written test-first while building each feature, and I haven't gone through
them all yet (see [A note on how this was built](#a-note-on-how-this-was-built)). I would remove the redundant ones,
rewrite the ones that check details rather than what a user sees, and make sure the important flows are each covered
once, clearly. A smaller suite would also run faster than the current 80 seconds or so.

**Translations (i18n).** All the text is written in English in the components, prices are formatted for `en-US`, and
sorting by title compares in English. I would move the text into message files with a library such as `react-i18next`
or FormatJS, take the language from the browser or a setting, and format prices and sort with that language. DummyJSON's
products are in English only, so only the app's own text would be translated.

**Monitoring.** Errors are shown to the user, but nobody else learns about them. I would add error tracking such as
Sentry: report the errors that reach the error screens and the failed requests (except an expired session), with source
maps uploaded at build time so the stack traces point to the code. I would also measure Core Web Vitals in real
browsers, to see how fast the pages load and respond for actual users.
