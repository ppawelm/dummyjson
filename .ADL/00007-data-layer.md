---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-19 # when the record was last updated
decision-makers: pawel
---

# 00007. Use TanStack Query, server pages where possible, and a Zustand store of local changes

## Context and Problem Statement

The API client exists ([ADR 00005](00005-api-client.md)) and checks every response
([ADR 00006](00006-validation-library.md)). Nothing caches its results yet, and nothing remembers the session's own
changes. DummyJSON has two gaps that the app has to fill: it can't combine search, category and price filters, and it
accepts writes without saving them.

How should the app cache server data, decide what to request for each view of the list, and keep the changes that
DummyJSON doesn't save?

These are decided together because they depend on each other. Where the changes are kept decides what a refetch can
overwrite, and how much is fetched decides where filtering, sorting and paging happen.

## Requirements

From the brief:

- "Use a data-fetching library, such as TanStack Query, or implement your own cache."
- "Treat a product query response as fresh for 10 seconds for the same query. Decide and document your refetching
  policy; cache retention is a separate concern."
- "Use DummyJSON's server-side search, category, sorting, and pagination capabilities where appropriate." Unsupported
  filters may be applied in the client.
- Search results match the title. Filters and sorting apply to the entire matching result set, and pagination reflects
  the filtered results.
- Create, update and delete send real requests. Their results survive refetches during the session, but not a page
  refresh.
- Optimistic updates are optional. If used, the previous state comes back when the request fails.
- The required integration test: with a filter active, edit a product so it no longer matches. It disappears, and after a
  refetch the list is still correct.

From earlier records:

- Only `lib/`, `app/` and `features/<x>/api` import the data-fetching library. Only `features/<x>/api` imports the API
  client ([ADR 00002](00002-application-architecture-and-directory-structure.md),
  [ADR 00003](00003-architecture-linter.md)).
- Filtering, sorting, paging and applying local changes are pure functions in `features/products/model/`, with no React
  or library imports (ADR 00002).
- Session changes live in `features/products/stores/`, apart from the cached server data (ADR 00002).
- The router doesn't load product data. No `loader` or `action` is used ([ADR 00004](00004-routing-library.md)).
- Filter, sort and page state is in the URL. Typing in the search box replaces the history entry (ADR 00004).
- The client doesn't retry. The data-fetching library does (ADR 00005).
- A product created in the app can't be updated or deleted through the API. DummyJSON returns 404 for it (ADR 00005).
- One invalid product fails the whole request (ADR 00006).

Inferred, not stated:

- _(inferred)_ The catalogue stays near its current 194 products.
- _(inferred)_ A failed save must not lose what the user typed.
- _(inferred)_ Changing the sort or the page never shows rows in a different order from the one DummyJSON would give.

### What the live API does

Checked on 2026-12-17 with the demo login, by scripts against `https://dummyjson.com/auth/products`.

| Check                                              | Result                                                                                                   |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Product count                                      | 194                                                                                                      |
| All products, every field (`limit=0`)              | 46 KB compressed, 0.65 s                                                                                 |
| All products, the 7 fields the app uses (`select`) | 17.7 KB compressed, 0.49 s. ADR 00005 left `select` out of the client                                    |
| One page of 10 products                            | 3.4 KB compressed, 0.42 s                                                                                |
| `/search?q=phone&category=smartphones`             | `category` is ignored. 23 products, from two categories                                                  |
| How `/search` matches                              | The query as one piece of text, in any letter case, in the **title or description**. See below           |
| `POST /auth/products/add`                          | Returns `id: 195`, every time                                                                            |
| `PATCH /auth/products/195`                         | 404                                                                                                      |
| `PUT` a new title, then `PUT` only a price         | The second response has the **original** title. Each response is built from DummyJSON's original product |
| Sorting by title, price and rating, both orders    | Matches a client sort with `Intl.Collator('en', { numeric: true })` for titles, and ties by ascending id |
| Equal values                                       | 118 products repeat an earlier price. Ties stay in ascending id order, in both directions                |
| Paging by price with `limit=30` and `skip`         | The pages join up into the full sorted list                                                              |
| One server page compared with client paging        | The same rows and total in 20 of 20 combinations of 5 categories (with none) and 4 sorts                 |
| Rate limit (not documented)                        | 100 requests per 10-second window, read from the `x-ratelimit-*` headers                                 |

> Note (2026-12-21): the list requests use `select` since [ADR 00018](00018-list-requests-select-fields.md), which
> asks for only the list's fields. The full list is now 5.2 KB compressed instead of 46 KB.

#### What `/search` matches

25 queries to `/auth/products/search?q=...&limit=0`, each compared with the full list of 194 products. A product counts
as a title match if its title contains the query, in any letter case.

| Query          | `/search` results | Title matches | Description only | Title matches missed |
| -------------- | ----------------- | ------------- | ---------------- | -------------------- |
| `phone`        | 23                | 8             | 15               | 0                    |
| `pro`          | 39                | 6             | 33               | 0                    |
| `the`          | 164               | 5             | 159              | 0                    |
| `a`            | 194               | 140           | 54               | 0                    |
| `premium`      | 8                 | 0             | 8                | 0                    |
| `smartphones`  | 2                 | 0             | 2                | 0                    |
| `apple iphone` | 1                 | 1             | 0                | 0                    |
| `iphone apple` | 0                 | 0             | 0                | 0                    |

- Every result matched the title or the description. None matched only the brand, category or tags (`smartphones` is a
  category, but only two descriptions contain the word).
- No title match was missed in any of the 25 queries. So `/search` returns a superset of the title matches, and keeping
  only the titles that contain the query gives the right result.
- Its `total` counts description matches too, so a title search can never use DummyJSON's paging.
- Word order matters, because the query is matched as one piece of text.

## Open Questions

1. **Is loading the whole catalogue acceptable, given that the brief asks for server-side features "where
   appropriate"?** This is part 2.
   _Answer (2026-12-17): no. Use server pages where possible (part 2, option C)._
2. **Should writes wait for the server, or be optimistic?** This is part 4.
   _Answer (2026-12-17): optimistic for create, edit and delete, as drawn on the FigJam board._
3. **What happens when someone edits or deletes a product they created in this session?** Left open by ADR 00002, open
   question 3.
   _Answer (2026-12-17): it's changed locally, without a request._
4. **How are created products identified?** This is part 5.
   _Answer (2026-12-17): a negative `id`, not a separate `localId`._
5. **Should a title search use `/search`, or the full list?**
   _Answer (2026-12-17): `/search` with `limit=0`, then keep only the titles that contain the query._
6. **When are local changes cleared?** The brief only covers a page refresh.
   _Answer (2026-12-17): on log-out, together with the query cache. An expired token keeps them, so logging in again
   doesn't lose work._
   _Changed by [ADR 00008](00008-auth-and-token-storage.md), open question 3 (2026-12-18): an expired or rejected token
   works like logging out, so it clears the local changes too._
7. **Does the token-storage record change any of this?** It isn't written yet. If it keeps the token across a refresh,
   the query cache and local changes still won't survive one. The README has to say that.
   _Answer (2026-12-19): yes, in one way. [ADR 00008](00008-auth-and-token-storage.md) keeps the token across a refresh,
   while the query cache and local changes are still lost, and the README says so. It also changes the answer to
   question 6._
8. **Won't a 10-second `staleTime` send too many requests?** Asked by the decision-maker.
   _Answer (2026-12-17): no, it sends fewer. `staleTime` never sends a request on its own. It only decides whether a
   trigger (mount, window focus, reconnect, a new query key) refetches. With TanStack Query's default, every trigger
   would refetch. The decision-maker chose to keep all three triggers._
9. **Does DummyJSON's search match titles only?** Asked by the decision-maker.
   _Answer (2026-12-17): no. It matches the title or the description, and never missed a title match in 25 queries. See
   "What `/search` matches"._
10. **In option C, what happens when many products are deleted and the remaining ones were on the server's third or
    fourth page?** Asked by the decision-maker.
    _Answer (2026-12-17): after the first local change, C loads the full list and pages it in the client, so page 1
    shows the first remaining products and the page count is right. Two cases are added to the setup: a page number past
    the end is clamped to the last page, and a failed full-list request shows the error state instead of a server page.
    Options A and B always page in the client, so they behave the same way._
11. **Is option B simpler than C?** Asked by the decision-maker.
    _Answer (2026-12-17): yes. B never switches from server pages to client paging, so it doesn't need to match
    DummyJSON's sort order, or the background load of the full list, or a paged request with a server total. It gives up
    server sorting and paging, and its first view downloads 46 KB instead of 3.4 KB._
12. **Is `Phone` the same query as `phone ` (other letter case, a trailing space)?**
    _Answer (2026-12-17): yes. The search text in the query key is trimmed and lower-cased, so both share one cache
    entry. DummyJSON's search and the title match both ignore letter case, so the results are the same._
13. **Should the list have a Refresh button?**
    _Answer (2026-12-17): no. Window focus and navigation already refetch stale data. The error state's retry button is
    the only manual refetch._

## Considered Options

**Part 1: fetching and caching**

|                          | TanStack Query 5.108.7               | SWR 2.5.1                                     | RTK Query (Toolkit 2.16.0)                                | Custom cache |
| ------------------------ | ------------------------------------ | --------------------------------------------- | --------------------------------------------------------- | ------------ |
| npm last modified        | 2026-12-08                           | 2026-09-22                                    | 2026-11-29                                                |              |
| React 19                 | Yes (`^18 \|\| ^19`)                 | Yes                                           | Yes, with react-redux 9.3.1                               | Yes          |
| "Fresh for 10 seconds"   | `staleTime: 10_000`                  | No such setting. `dedupingInterval` (2 s)     | No stale state. `refetchOnMountOrArgChange: 10`           | We write it  |
| Cache retention          | `gcTime`, 5 minutes by default       | None documented. The default cache is a `Map` | `keepUnusedDataFor`, 60 s by default                      | We write it  |
| Refetch triggers         | Mount, focus, reconnect, if stale    | Mount, focus, reconnect                       | Off by default. Focus and reconnect need `setupListeners` | We write it  |
| Retries                  | 3 for queries, 0 for writes          | On, with exponential backoff                  | None by default                                           | We write it  |
| Optimistic with rollback | Through the cache or the UI, by hand | `optimisticData`, `rollbackOnError`           | `updateQueryData` in `onQueryStarted`, then `undo()`      | We write it  |
| Size, minified and gzip  | 10.5 KB                              | 7.0 KB                                        | 32.3 KB, with the store and React bindings                | Smallest     |

Sizes are the imports this app would need, bundled with esbuild 0.28.2 without React, then gzipped. They are estimates,
not the final build.

**Part 2: how much to fetch for the list.** Each option is drawn on the
[FigJam board](https://www.figma.com/board/HFXPu3Cf0yN1CNKVKYgLTS/Data-layer--read-flow).

- **A. Everything once.** Load all products with `limit=0`. Filter, sort and page in the client.
- **B. Narrowed by the server.** Use `/search` or `/category/{slug}` with `limit=0` when that filter is set, otherwise the
  full list. Do the rest in the client.
- **C. Server pages where possible.** Use one server page (`limit`, `skip`, `sortBy`, `order`, optionally
  `/category/{slug}`) when there's no title search, no price range and no local change. A title search uses B's
  `/search`. Anything else uses A's full list.

A fourth option was ruled out:

- **D. A backend-for-frontend (BFF).** A small server of our own sits between the app and DummyJSON. It filters by title,
  category and price in one place, returns correct pages and totals, keeps created, edited and deleted products, assigns
  real ids, and can hold the DummyJSON token itself, giving the browser an `httpOnly` cookie. The app would always
  request one page, and the client-side store of local changes would no longer be needed.
  **Ruled out** because the brief describes the app calling DummyJSON directly: it asks for the Bearer token on product
  and category requests, for DummyJSON's own endpoints and parameters, and for "a local copy of product changes", and
  its required test is about that local copy surviving a refetch. A BFF would remove the problems the brief asks to see
  handled, and add a second service to build, run and explain. It's a candidate for the README's "one improvement with
  more time".

|                                 | A. Everything once     | B. Narrowed by the server             | C. Server pages where possible                     |
| ------------------------------- | ---------------------- | ------------------------------------- | -------------------------------------------------- |
| DummyJSON features used         | None besides `limit=0` | Search, category                      | Search, category, sorting, pagination              |
| First view downloads            | 46 KB                  | 46 KB                                 | 3.4 KB                                             |
| Changing a filter, sort or page | No request             | A request for a new title or category | A request for every new page, sort or category     |
| Ways to load the list           | 1                      | 3 URLs, one client pipeline           | 3, and the client must sort exactly like DummyJSON |
| After the first local change    | Nothing changes        | Nothing changes                       | Full list while the session has any local change   |
| Changes to today's API client   | None                   | Add `searchProducts`, `getByCategory` | Same as B, plus a paged list with a total          |

**Part 3: where local changes live**

- **A. A separate store**, combined with the server data every time the list is computed. Zustand 5.1.0 (0.4 KB), or a
  small store of our own with `useSyncExternalStore`.
- **B. The query cache**, changed with `setQueryData`.
- **C. Inside the request functions**, so the cache receives data that already includes the changes.

**Part 4: when a change shows up**

- **A. After the server confirms it.**
- **B. Immediately (optimistic)**, undone if the request fails.

**Part 5: how created products are identified**

- **A. A negative `id`** (-1, -2, ...), in the same field as every other product.
- **B. An extra `localId`**, only on created products, next to DummyJSON's `id: 195`.
- **C. A `localId` on every product**, used everywhere in the app, with a `serverId` that's `null` for created products.

## Recommendation

| Part                | Recommendation                                                           |
| ------------------- | ------------------------------------------------------------------------ |
| 1. Fetching         | TanStack Query                                                           |
| 2. How much         | C. Server pages where possible, with B as the simpler alternative        |
| 3. Local changes    | A. A separate store, with Zustand                                        |
| 4. Timing           | B. Optimistic, with rollback of only the failed product's entry          |
| 5. Created products | A. A negative `id`, kept in a `created` group so the sign isn't the rule |

### 1. TanStack Query

It's the only option with a setting for freshness and a separate one for retention, so the code reads like the brief's
requirement. SWR has neither, and RTK Query has no stale state, only per-trigger refetch rules, and brings Redux.

| Setting           | Value                                                            | Why                                                                                          |
| ----------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Freshness         | `staleTime: 10_000` for every product query                      | See "Freshness and the same query" below                                                     |
| Refetch policy    | On a new key, mount, window focus and reconnect, only when stale | See "Refetching policy" below                                                                |
| Retention         | `gcTime` of 5 minutes                                            | See "Cache retention" below                                                                  |
| Retries (queries) | Twice, for network errors, 429 and 5xx                           | Other 4xx responses won't change on a retry. The default is 3 for any error                  |
| Retries (writes)  | `retry: 0`, set explicitly                                       | A repeated POST would create a second product                                                |
| Categories        | `staleTime` and `gcTime` both `Infinity`                         | They don't change during a session, and every list view needs them                           |
| After a write     | No invalidation                                                  | DummyJSON would return the old data. With a real backend, this becomes an invalidation       |
| Between pages     | `placeholderData: keepPreviousData`                              | The previous rows stay visible while the next page or sort loads                             |
| Writes offline    | `networkMode: 'always'`                                          | The default pauses writes while offline, so the change would neither stay nor be rolled back |

> Note (2026-12-21): categories don't change because DummyJSON's are fixed: it has no way to add one, and the form
> offers only the listed ones. With a backend where people add categories, an open tab would miss a new one until a
> refresh, so this would become a long but finite `staleTime`, or a refetch after adding a category.

The brief asks for the refetching policy and cache retention as two decisions. They are separate settings and answer
different questions:

- **Freshness** (`staleTime`): may cached data be used **without asking the server**?
- **Refetching policy**: **when** is the server asked again for data that's no longer fresh?
- **Retention** (`gcTime`): how long is data kept **after nothing on screen uses it**?

Retained data can be stale, and fresh data is always retained. Stale data that's still in the cache is shown at once
while it's fetched again in the background.

#### Freshness and "the same query"

Every product query is fresh for 10 seconds: the list, a search, a category and a single product (`/products/:id`).
Categories are the one exception, because they don't change during a session.

"The same query" means the same query key. The key holds **only what is sent to DummyJSON**, taken from the URL after it
has been parsed, with default values left out:

| Query           | Key                                                       | Not in the key, because the client applies it |
| --------------- | --------------------------------------------------------- | --------------------------------------------- |
| One server page | `['products', 'page', { category, sortBy, order, page }]` |                                               |
| A title search  | `['products', 'search', { q }]`                           | Category, price range, sort, page             |
| A category      | `['products', 'category', { slug }]` (option B only)      | Price range, sort, page                       |
| The full list   | `['products', 'all']`                                     | Every filter, sort and page                   |
| One product     | `['products', 'detail', id]`                              |                                               |
| Categories      | `['categories']`                                          |                                               |

- The search text in the key is **trimmed and lower-cased**, so `Phone` and `phone ` share one entry. DummyJSON's search
  and the app's title match both ignore letter case. Spaces inside the text are kept, because both match the query as
  one piece of text. The URL keeps what the user typed, so the search box shows it unchanged.
- The search box is debounced, so a key is created for the finished text, not for each letter.
- Changing a filter that the client applies, such as the price range, uses the same cached response. It sends no
  request, whatever its age.

#### Refetching policy

A request is sent only when one of these happens, and only if the data for that key is **missing or stale**:

| Trigger                                  | Example                                  | TanStack Query setting                 |
| ---------------------------------------- | ---------------------------------------- | -------------------------------------- |
| A new query key                          | Another page, sort, category or search   | Built in                               |
| A component using the key mounts         | Returning from the edit page to the list | `refetchOnMount: true` (default)       |
| The window gets focus again              | Switching back to the browser tab        | `refetchOnWindowFocus: true` (default) |
| The network comes back                   | Wi-Fi reconnects                         | `refetchOnReconnect: true` (default)   |
| The user presses retry on an error state | The list failed to load                  | `refetch()`, which ignores freshness   |

- **Fresh data never causes a request.** A mount or a focus within 10 seconds of the last response uses the cache.
- Focus and reconnect refetch only queries that something on screen uses. Cached entries for other pages wait until they
  are shown again.
- **Nothing refetches on a timer.** There's no polling (`refetchInterval` stays off), so data that's never shown again
  is never requested again.
- **No refetch after a write.** DummyJSON would return the unchanged product. The local changes store shows the change
  instead, and it's applied to every response, so a later refetch can't undo it.
- **No Refresh button.** Focus and navigation already refetch stale data.
- **If a background refetch fails** while rows are already shown, the rows stay visible with a small notice, and the
  next trigger tries again. The full error state appears only when there's nothing cached to show.
- In the worst case, each query on screen is requested once per trigger after it has gone stale. That stays far below
  DummyJSON's 100 requests per 10 seconds.

#### Cache retention

- An entry is kept for **5 minutes after the last component using it unmounts** (`gcTime`, TanStack Query's default).
  While anything on screen uses it, it's never removed.
- **Why 5 minutes:** it covers the usual round trips, such as list to edit and back, or flicking between recent pages and
  searches, which then show rows at once instead of a loading state. With `0`, every return to the list would start
  empty. With `Infinity`, every search typed in a session would stay in memory, each holding up to all 194
  products.
- **Categories are never removed** (`gcTime: Infinity`). Every list view needs them, and they're one small response.
- With option C, every page and sort is its own entry. Ten products per entry is small, so this doesn't need a lower
  limit.
- **Log-out removes everything** (`queryClient.clear()`), together with the local changes store.
- **Nothing is kept across a page refresh.** No persister is used, which matches the brief: local changes don't have to
  survive a refresh either.
- The local changes store isn't part of the query cache, so `gcTime` never removes a local change.

#### A timeline

The list with no filters, opened at 0 s:

| Time  | What happens                                   | Request?                                                                                                                               |
| ----- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 0 s   | The list opens                                 | Yes. Nothing is cached                                                                                                                 |
| 5 s   | The user opens a product's edit page           | Yes, for that product. The list entry stays, unused                                                                                    |
| 8 s   | Back to the list                               | No. The list is still fresh                                                                                                            |
| 15 s  | The user switches tabs and comes back          | Yes, in the background. The rows stay on screen                                                                                        |
| 20 s  | The user types "phone" in the search           | Yes, after the debounce. A new key                                                                                                     |
| 22 s  | The user sets a price range                    | No. The client filters the cached search results                                                                                       |
| 30 s  | The user clears the search and the price range | Yes, in the background. The list entry is shown at once, but it's stale                                                                |
| 31 s  | The user leaves for another app                | No                                                                                                                                     |
| 6 min | The user returns to the tab                    | Yes, in the background. The list stayed on screen, so it was kept. The search and the product, unused for over 5 minutes, were removed |

### 2. Server pages where possible

The brief names all four server features. C uses each of them where it gives a correct result, and falls back where it
can't:

| View                                                     | Loaded with                                                   | Filtered, sorted and paged by |
| -------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------- |
| A title search, with or without anything else            | Every result: `/auth/products/search?q=...&limit=0`           | The client                    |
| No title search, no price range **and** no local changes | One page: `/auth/products` or `/auth/products/category/:slug` | DummyJSON                     |
| Anything else                                            | The full list: `/auth/products?limit=0`                       | The client                    |

- Each way has its own query key, so each is fresh for 10 seconds on its own.
- A title search can't use server pages: DummyJSON's total and page boundaries would include description matches.
- One deleted or created product shifts every later page, so the full list is used while the session has any local
  change.
- The client sorts with `Intl.Collator('en', { numeric: true })` and breaks ties by ascending id. That matched DummyJSON
  for every sort checked, so switching from server pages to client paging doesn't reorder rows.
- Opening a form or the delete dialog loads the full list in the background, so the first optimistic change usually shows
  at once. Until it arrives, the current server page shows with the change applied.
- If the full list fails to load after a local change, the list shows its error state with a retry. It doesn't fall back
  to a server page, whose rows and total would be wrong.
- In every option, a page number past the end, for example after many deletions, is clamped to the last page, and the
  URL is replaced rather than pushed.

The cost is real: three ways to load one screen, and a sort order that relies on behaviour DummyJSON doesn't document.
A test recorded from the live API guards the sort order.

**Choose B instead** if one code path matters more than using server sorting and paging. B still uses search and
category, and its argument for the README is short: sorting and paging on the server stop being correct as soon as a
price filter or a local change is involved. The weakness of that argument is the default view, which has neither and is
the one most people see.

**A is the simplest**, but it uses none of the four features the brief names, so the README would have to argue that
none of them is appropriate.

### 3. A separate store

A pure function in `model/` applies the local changes to the server data before the filters run. An edited product is
then checked against the filters again with no extra code, and a refetch can't overwrite a change. **The query cache
(B) fails the brief's required test**: the next refetch replaces the edit with DummyJSON's unchanged product.

```ts
type LocalChange =
    | { kind: 'created'; product: Product }
    | { kind: 'edited'; product: Product } // the whole product, not only the changed fields
    | { kind: 'deleted' };

type LocalChanges = Record<number, LocalChange>; // by product id
```

- Each product has at most one entry, so undoing a write means putting back that one entry.
- **Edits are stored from the form's values, not the server's response.** Each response is built from DummyJSON's
  original product, so a second edit would undo the first.
- Because edits are stored whole, an edited product that newly matches a search or category is added to those results,
  even though DummyJSON's response doesn't contain it.
- Zustand rather than our own store: it's 0.4 KB, and an own store with `useSyncExternalStore` would bring its snapshot
  rules to explain and test. Zustand's state can be read and reset outside React with `getState` and `setState`, which
  log-out needs.

### 4. Optimistic writes

This is the flow on the FigJam board:

1. Block a second write to the same product. Its edit and delete buttons are disabled while one is in progress.
2. Record the change in the store. The list shows it at once.
3. Send the request. On success, the response is ignored and a toast confirms it.
4. On failure, restore **only that product's previous entry**, and show an error toast with "Try again", which reopens
   the form with the values the user typed. Restoring a copy of the whole store could undo another product's change that
   succeeded in the meantime.

- Recording, sending and undoing are one `async` function run by `useMutation`. It doesn't depend on the form, which has
  unmounted by the time the response arrives.
- The page returns to the list before the response, so a failure appears after the form is gone. That's why the typed
  values have to be kept for "Try again". Waiting for the server (A) avoids this, and requests take about 0.4 s, so A is
  the safer choice if rollback doesn't need demonstrating.

### 5. A negative `id`

DummyJSON gives every created product `id: 195`, and that id can't be used for anything afterwards. So there's no real
server id to keep.

- **A keeps one identity in one field**, so React keys, links, lookups and deletes work the same way for every product.
  Created products are stored in their own `created` entries, so the code asks "is it created?", and the minus sign only
  guarantees that ids don't clash.
- **B is the risky one.** Several products would share `id: 195`, and every use would have to remember `localId ?? id`.
  TypeScript can't catch a place that forgets.
- **C is sound**, and it's right for a backend that really saves. Here it adds a conversion to every request and response
  for an id that's never used.
- Editing or deleting a created product changes the store only, with no request. `/products/-1` after a page refresh is
  shown as not found.

### Proposed setup

```text
src/lib/query-client.ts                               QueryClient with the settings above
src/features/products/api/                            server-only query and mutation hooks; the only place that imports TanStack Query
src/features/products/stores/local-changes-store.ts   Zustand store of created, edited and deleted products
src/features/products/model/                          pure rules: choose the request, apply changes, filter, sort, paginate
src/features/products/hooks/                          the public hooks pages and components use, combining api/, the store and the model
```

- Pages and components use only `hooks/`: `useProducts`, `useProduct`, `useCategories`, `useCreateProduct`,
  `useUpdateProduct` and `useDeleteProduct`. The read hooks return plain objects with a `refetch` for "Try again", and
  the write hooks return the mutation. `api/` holds the matching server-only hooks
  (`useProductsQuery`, `useAddProductMutation` and so on) and doesn't import the store. A lint rule enforces both, so the
  local changes can't be skipped by a component that reads `api/` directly.
- A write's `api/` hook sends one request inside a function from `hooks/`, which records the change, locks the product
  and rolls back on failure. The create and edit hooks load the full list when the form opens, and the edit and delete
  hooks give `isSaving(id)`. The product id travels with each write, not with the hook, because TanStack hands a
  pending write the callbacks of the latest render: they must get the product that was written.
- Log-out clears the query cache and the store together.
- The README states that local changes don't survive a page refresh, and why DummyJSON makes that necessary.

### Left out

- Where the token is stored, and refresh tokens. That's the token-storage record.
- Prefetching on hover, and offline support.

## Decision Outcome

Chosen on 2026-12-17. Every part follows the recommendation:

| Part                | Choice                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------- |
| 1. Fetching         | TanStack Query, with the settings, refetching policy and retention described above       |
| 2. How much         | C. Server pages where possible                                                           |
| 3. Local changes    | A. A separate store, with Zustand                                                        |
| 4. Timing           | B. Optimistic for create, edit and delete, with rollback of only the failed product      |
| 5. Created products | A. A negative `id`. Editing or deleting a created product changes it locally, no request |

Part 2 was chosen after the decision-maker asked how C behaves when many products are deleted (open question 10),
whether B is simpler (open question 11) and whether DummyJSON's search matches titles only (open question 9). The
refetch triggers, the search key and the Refresh button were decided in open questions 8, 12 and 13.

The decision-maker accepted this record on 2026-12-19, with the code and tests in place.

### Consequences

- Good, because the first view downloads one page, and DummyJSON's search, category, sorting and paging are all used
  where they give a correct result.
- Good, because freshness, refetching and retention are separate settings, each documented with its reason.
- Good, because a refetch can't overwrite a local change, so the brief's required test passes by design.
- Good, because changes show at once, and a failed one is undone without touching other products.
- Bad, because there are three ways to load one screen, and each has to be tested and explained in the README.
- Bad, because the client's sort order depends on DummyJSON behaviour that isn't documented. A test recorded from the
  live API guards it, but DummyJSON could change it.
- Bad, because after the first price filter or local change the full list is loaded anyway, so the saving is limited to
  sessions without them.
- Bad, because a failed save appears after the user has left the form, so the typed values have to be kept for "Try
  again".
- Neutral, because `features/products/api` grows from one list method to three: paged, search and full.

### Confirmation

Tests to write:

- [x] The brief's scenario: with a filter active, an edited product leaves the list, and is still absent after a
      refetch.
- [x] A search for a word that also appears in descriptions lists and counts only title matches.
- [x] No second request within 10 seconds for the same key, and one on the next focus after that.
- [x] `Phone` and `phone ` share one cache entry, and changing the price range sends no request.
- [x] An entry that nothing uses is removed after 5 minutes, and categories are never removed.
- [x] A failed background refetch keeps the rows on screen. The error state appears only with nothing cached.
- [x] Product and category requests go to `/auth/...` with the Bearer token.
- [x] A failed create, edit or delete restores the list, and one product's failed write keeps another product's
      successful change.
- [x] Editing or deleting a created product sends no request.
- [x] For each sort, the client's order equals the order recorded from DummyJSON.
- [x] Deleting a product from a server page fills the page up and lowers the total by one.
- [x] Each view loads with the request in the table in "Server pages where possible", and a page past the end is
      clamped.

Also checked by hand once the pages exist: the brief's scenario through the real list and edit form, and "Try again"
reopening the form with the typed values.

## Pros and Cons of the Options

### 1. Fetching and caching

**TanStack Query**

- Good, because freshness and retention are separate, named settings, as the brief describes them.
- Good, because it's the library the brief names, and it passes the `AbortSignal` that ADR 00005's client accepts.
- Bad, because its cache-based optimistic updates go unused. Local changes live in a store instead.

**SWR**

- Good, because it's smaller, and has optimistic updates with rollback built in.
- Bad, because it has no freshness setting. `dedupingInterval` can be stretched to 10 seconds, but it's meant for
  duplicate requests. Its default cache has no documented retention setting or eviction.

**RTK Query**

- Good, because local changes could live in the same Redux store.
- Bad, because cached data has no stale state, so the 10 seconds has to be set per trigger, and focus and reconnect need
  `setupListeners`. It also brings Redux into an app that doesn't otherwise need it.

**Custom cache**

- Good, because it has no dependency, and the brief allows it.
- Bad, because sharing requests, cancelling, retrying and cleaning up become our code to write, test and explain.

### 2. How much to fetch

**A. Everything once**

- Good, because there's one code path, and filtering, sorting and paging are instant after the first load.
- Good, because today's API client already does this, with no change.
- Bad, because it doesn't use DummyJSON's search, category, sorting or paging, which the brief names.
- Bad, because it doesn't scale. A catalogue of thousands would need filtering on the server.

**B. Narrowed by the server**

- Good, because it uses search and category, and each filter gets its own 10-second cache entry.
- Good, because it's one client pipeline after the request.
- Bad, because each new title or category waits for a request, and the default view still loads everything.

**C. Server pages where possible**

- Good, because the first view downloads the least, and it uses all four server features where they're correct.
- Bad, because there are three ways to load one screen, all to test and explain.
- Bad, because matching DummyJSON's sort order relies on behaviour that isn't documented.
- Bad, because after the first price filter or local change it loads the full list anyway.

**D. A BFF (ruled out)**

- Good, because filtering, paging and saving happen in one place, so the app needs one paged query and no local store.
- Good, because the token can stay on the server, out of reach of the page's JavaScript.
- Good, because it can cache DummyJSON's catalogue and stay well under its rate limit.
- Bad, because the brief expects the app to call DummyJSON directly and to keep its own copy of changes.
- Bad, because it's a second service, and `npm run dev` would have to start both.

### 3. Where local changes live

**A. A separate store**

- Good, because a refetch can't overwrite it, and the rule that applies it can be tested without React or a network.
- Bad, because every place that shows products has to apply it. One hook per query keeps that inside `products/`.

**B. The query cache**

- Good, because it's TanStack Query's documented way, and needs no store.
- Bad, because the next refetch replaces the change with DummyJSON's data. It fails the brief's required test.

**C. Inside the request functions**

- Good, because components can't forget to apply the changes.
- Bad, because the cache holds an old combination after each write, so every write needs a refetch or a second update.

### 4. When a change shows up

**A. After the server confirms it**

- Good, because the screen never shows a change the server refused, and a failed save keeps the form open.
- Bad, because every write waits for a response, and there's no rollback to show.

**B. Optimistic**

- Good, because it feels instant, and shows how rollback is handled.
- Bad, because a failed save has to restore both the product and the form, and overlapping writes to one product need
  blocking.

### 5. How created products are identified

**A. A negative `id`**

- Good, because every product has one id in one field.
- Bad, because `/products/-1` looks odd in the address bar, and a backend that really saved would need it replaced.

**B. An extra `localId` on created products**

- Good, because it's clear which products are local, and DummyJSON's data is unchanged.
- Bad, because several products share `id: 195`, and every use has to check `localId` first.

**C. A `localId` on every product**

- Good, because identity is explicit, and it would work unchanged with a backend that saves.
- Bad, because every request and response needs converting, and there are two ids to explain.

## More Information

Read on 2026-12-17:

- TanStack Query: [Important defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults),
  [Optimistic updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates),
  [Network mode](https://tanstack.com/query/latest/docs/framework/react/guides/network-mode) and
  [Paginated queries](https://tanstack.com/query/latest/docs/framework/react/guides/paginated-queries).
- TanStack Query reference: [useQuery](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery) and
  [useMutation](https://tanstack.com/query/latest/docs/framework/react/reference/useMutation).
- SWR: [API](https://swr.vercel.app/docs/api), [Mutation](https://swr.vercel.app/docs/mutation),
  [Revalidation](https://swr.vercel.app/docs/revalidation), [Error handling](https://swr.vercel.app/docs/error-handling)
  and [Cache](https://swr.vercel.app/docs/advanced/cache).
- RTK Query: [Cache behavior](https://redux.js.org/toolkit/rtk-query/usage/cache-behavior) and
  [Request behavior](https://redux.js.org/toolkit/rtk-query/usage/request-behavior) and
  [Manual cache updates](https://redux.js.org/toolkit/rtk-query/usage/manual-cache-updates).
- Zustand: the [README](https://github.com/pmndrs/zustand). Its docs site returned 404.
- The npm registry, for the versions, last-modified dates and React peer ranges in the tables.
- The [FigJam board "Data layer: read flow"](https://www.figma.com/board/HFXPu3Cf0yN1CNKVKYgLTS/Data-layer--read-flow),
  which draws part 2's three options and part 4's optimistic flow.

Measured on 2026-12-17:

- The API tables come from scripts run against the live API, with the demo login. Times are from one connection.
- Bundle sizes come from esbuild 0.28.2, with react-redux 9.3.1 added for RTK Query.
- The rate limit's window, from `x-ratelimit-reset` on requests a few seconds apart. A new window started 10 seconds
  after the previous one.

Not verified:

- SWR's default `errorRetryCount`. Its API page lists the option without a default.
- That SWR keeps every entry for the app's lifetime. Its cache page documents only manual removal and no eviction, so
  this is a reading of what the page leaves out, not something it says.
- The rate limit's window length is measured, not documented, so DummyJSON could change it.

Related: [ADR 00002](00002-application-architecture-and-directory-structure.md), whose open question 3 is answered here,
[ADR 00003](00003-architecture-linter.md), [ADR 00004](00004-routing-library.md),
[ADR 00005](00005-api-client.md) and [ADR 00006](00006-validation-library.md). Token storage gets its own record.
