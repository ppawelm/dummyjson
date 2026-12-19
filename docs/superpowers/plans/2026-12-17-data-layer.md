# Data Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cache DummyJSON data with TanStack Query, load the product list from server pages where possible, and keep the
session's created, edited and deleted products in a Zustand store with optimistic writes.

**Architecture:** Pure rules in `features/products/model/` choose the request for the URL's filters, apply the local
changes, filter, sort and paginate. Query and mutation hooks in `features/products/api/` are the only feature code that
imports TanStack Query. `features/products/hooks/use-product-list.ts` combines them into one page of rows. No page or UI
uses them yet; the products page, forms and toasts come in later plans, including replacing the URL when the page
number is clamped.

**Tech Stack:** React 19.3.1, TypeScript 6.0.3, TanStack Query 5.108.7, Zustand 5.1.0, Zod 4.6.7, Vitest 5.1.2, jsdom
31.3.0, Testing Library (React 16.3.3, DOM 10.4.2)

**Spec:** `.ADL/00007-data-layer.md` (the "Recommendation" and "Decision Outcome" sections), with
`.ADL/00005-api-client.md` for the client conventions.

## Global Constraints

- npm only, with exact versions (`.npmrc` has `save-exact=true`). Commit `package-lock.json`.
- Product queries: `staleTime: 10_000`, `gcTime: 5 * 60_000`. Categories: `staleTime: Infinity`, `gcTime: Infinity`.
- Refetch on a new key, mount, window focus and reconnect (TanStack defaults). No `refetchInterval`. No invalidation
  after writes. No Refresh button.
- Query retries: at most 2, only for network errors (`status === null`), 429 and 5xx. Mutations: `retry: 0`,
  `networkMode: 'always'`.
- The search text in a query key is `q.trim().toLowerCase()`. A search that is empty after trimming is no search.
- A query key holds only what is sent to DummyJSON (ADR 00007, "Freshness and the same query").
- Client sort: titles with `new Intl.Collator('en', { numeric: true })`, ties by ascending `id`, in both directions.
- Page size: 10.
- Edits are stored from the form's values, never from the server's response.
- Created products get ids -1, -2, ... Editing or deleting one sends no request.
- A failed write restores only that product's previous store entry.
- Only `lib/`, `app/` and `features/<x>/api` import `@tanstack/react-query`. `model/` imports no npm package.
- Committed tests never call the real DummyJSON.
- `eslint.config.js` requires braces on every `if`. Prettier: 4 spaces, single quotes, semicolons.
- Commit on `development`. Don't push. Stage files by name. This plan stays
  untracked.
- Don't change ADR 00007's status. It stays `proposed`.

## Review Focus

Cases the ADR doesn't spell out, each with a test in the task named:

1. `/products/-1` after a page refresh (a created id that no longer exists) shows not found and sends no request
   (Task 6).
2. A search of only spaces behaves as no search, so the list keeps using server pages (Tasks 3 and 4).
3. Deleting the only product on the last page lands on the previous page, not on an empty one (Task 3).
4. A double click on Save or Delete sends one request, and the second call is refused (Task 7).
5. Search text with `&`, `#` or `%` reaches DummyJSON intact (Task 2).

## Files

| File                                                     | Responsibility                                                  |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| `package.json`, `package-lock.json`, `vite.config.ts`    | New dependencies, jsdom test environment                        |
| `eslint.config.js`                                       | TanStack Query allowed only in `lib/`, `app/`, `features/*/api` |
| `src/lib/query-client.ts`                                | The `QueryClient` and its defaults                              |
| `src/app/provider.tsx`, `src/main.tsx`                   | `QueryClientProvider` around the router                         |
| `src/app/log-out.ts`                                     | Clears the token, the query cache and the local changes         |
| `src/lib/api-client/products/{api,schemas}.ts`           | `getProductPage`, `searchProducts`                              |
| `src/features/products/model/product.ts`                 | `Product`, `ProductValues`, `withValues`                        |
| `src/features/products/model/product-filters.ts`         | Filters type, search normalisation, filter, sort, paginate      |
| `src/features/products/model/local-changes.ts`           | `LocalChange`, `applyLocalChanges`                              |
| `src/features/products/model/list-request.ts`            | Which request a view needs                                      |
| `src/features/products/model/product-list.ts`            | Builds one page of rows from a response and the local changes   |
| `src/features/products/stores/local-changes-store.ts`    | Zustand store: changes, writes in progress, created ids         |
| `src/features/products/api/query-keys.ts`                | Every query key                                                 |
| `src/features/products/api/get-products.ts`              | List query, full-list prefetch                                  |
| `src/features/products/api/get-product.ts`               | One product, checking the store first                           |
| `src/features/products/api/get-categories.ts`            | Categories                                                      |
| `src/features/products/api/save-product.ts`              | Create, update and delete, optimistic                           |
| `src/features/products/hooks/use-product-list.ts`        | Filters in, one page of rows out                                |
| `src/testing/fixtures/products.json`, `sort-orders.json` | Recorded from DummyJSON once                                    |
| `src/testing/fake-dummyjson.ts`                          | A `fetch` that behaves like DummyJSON, with failures on request |
| `src/testing/render-with-query.tsx`                      | `renderHook` with a fresh `QueryClient`                         |
| `README.md`                                              | Data fetching, caching and local changes                        |

---

### Task 1: Dependencies, the query client and the provider

**Files:**

- Modify: `package.json`, `package-lock.json`, `vite.config.ts`, `eslint.config.js`, `eslint.boundaries.js`,
  `src/main.tsx`
- Create: `src/lib/query-client.ts`, `src/app/provider.tsx`
- Test: `src/lib/query-client.test.ts`

**Interfaces:**

- Produces: `createQueryClient(): QueryClient`, `queryClient: QueryClient` (the app's instance),
  `shouldRetry(failureCount: number, error: unknown): boolean`, `PRODUCT_STALE_TIME = 10_000`,
  `PRODUCT_GC_TIME = 300_000` from `src/lib/query-client.ts`. `AppProvider` from `src/app/provider.tsx`.

- [ ] **Step 1: Install**

Run: `npm install @tanstack/react-query@5.108.7 zustand@5.1.0` and
`npm install -D jsdom@31.3.0 @testing-library/react@16.3.3 @testing-library/dom@10.4.2`
Expected: `package.json` lists the five at exact versions.

- [ ] **Step 2: Set the test environment**

In `vite.config.ts`, import `defineConfig` from `vitest/config` and add `test: { environment: 'jsdom' }`.
Run: `npm test` Expected: the existing API client tests still pass.

- [ ] **Step 3: Write the failing test**

```ts
test('product queries are fresh for 10 s and kept for 5 min', () => {
    const { queries } = createQueryClient().getDefaultOptions();
    expect(queries).toMatchObject({ staleTime: 10_000, gcTime: 300_000 });
    expect(queries?.refetchInterval).toBeUndefined();
});
test('writes are never retried and never paused offline', () => {
    expect(createQueryClient().getDefaultOptions().mutations).toMatchObject({
        retry: 0,
        networkMode: 'always',
    });
});
test.each([
    [new ApiError('x', null), 0, true],
    [new ApiError('x', 503), 1, true],
    [new ApiError('x', 429), 0, true],
    [new ApiError('x', 503), 2, false],
    [new ApiError('x', 404), 0, false],
    [new ApiError('x', 401), 0, false],
    [new Error('bug'), 0, false],
])('shouldRetry(%o, after %i failures) is %s', (error, failures, expected) => {
    expect(shouldRetry(failures, error)).toBe(expected);
});
```

- [ ] **Step 4: Run it to see it fail**

Run: `npx vitest run src/lib/query-client.test.ts` Expected: FAIL, module not found.

- [ ] **Step 5: Implement `src/lib/query-client.ts`**

`createQueryClient()` sets the defaults above with `retry: shouldRetry` for queries. Export one `queryClient` created
from it for the app.

- [ ] **Step 6: Run it to see it pass**

Run: `npx vitest run src/lib/query-client.test.ts` Expected: PASS.

- [ ] **Step 7: Provide it**

`AppProvider` renders `<QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider>`.
`main.tsx` renders `<AppProvider />` inside `StrictMode`, and imports only from `@/app/`.

- [ ] **Step 8: Restrict the import**

In `eslint.config.js`, add a block for `src/features/*/{components,hooks,stores,model}/**` and `src/components/**` with
`'no-restricted-imports': ['error', { paths: [{ name: '@tanstack/react-query', message: 'Only lib/, app/ and features/*/api may import TanStack Query (ADR 00002).' }] }]`,
and `ignores: ['**/*.test.{ts,tsx}']`: tests may import anything (ADR 00003), and the hook tests need `focusManager`.
Delete the matching TODO in `eslint.boundaries.js`.
Check: add `import '@tanstack/react-query';` to a scratch file `src/features/products/hooks/x.ts`, run `npm run lint`,
expect the message, then delete the file.

- [ ] **Step 9: Verify and commit**

Run: `npm run lint && npm test && npm run build` Expected: all pass.

```bash
git add package.json package-lock.json vite.config.ts eslint.config.js eslint.boundaries.js src/main.tsx src/lib/query-client.ts src/lib/query-client.test.ts src/app/provider.tsx
git commit -m "feat: add TanStack Query with 10 s freshness and 5 min retention"
```

---

### Task 2: Paged and search requests in the API client

**Files:**

- Modify: `src/lib/api-client/products/api.ts`, `src/lib/api-client/products/schemas.ts`
- Test: `src/lib/api-client/products/api.test.ts`

**Interfaces:**

- Produces: `getProductPage(params: PageParams, signal?: AbortSignal): Promise<{ products: Product[]; total: number }>`
  where `PageParams = { category?: string; sortBy?: 'title' | 'price'; order?: 'asc' | 'desc'; skip: number; limit: number }`;
  `searchProducts(q: string, signal?: AbortSignal): Promise<Product[]>` (always `limit=0`); schema `productPageSchema`.

- [ ] **Step 1: Write the failing tests** (in the existing file's style, with `respond` and `sent`)

```ts
test('getProductPage asks for one sorted page', async () => {
    respond({ products: [product], total: 194, skip: 20, limit: 10 });
    expect(
        await getProductPage({
            sortBy: 'price',
            order: 'desc',
            skip: 20,
            limit: 10,
        }),
    ).toEqual({ products: [product], total: 194 });
    expect(sent().path).toBe(
        '/auth/products?limit=10&skip=20&sortBy=price&order=desc',
    );
});
test('getProductPage uses the category route', async () => {
    respond({ products: [], total: 0 });
    await getProductPage({ category: 'home-decoration', skip: 0, limit: 10 });
    expect(sent().path).toBe(
        '/auth/products/category/home-decoration?limit=10&skip=0',
    );
});
test('searchProducts loads every result and encodes the text', async () => {
    respond({ products: [product], total: 1 });
    expect(await searchProducts('a&b #1 50%')).toEqual([product]);
    expect(sent().path).toBe(
        '/auth/products/search?q=a%26b+%231+50%25&limit=0',
    );
});
```

Add both to the existing "can be cancelled" `test.each`.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/lib/api-client/products` Expected: FAIL, not exported.

- [ ] **Step 3: Implement both functions** with `URLSearchParams` (parameters in the order the tests show; leave out
      `sortBy` and `order` when unset). The category slug goes through `encodeURIComponent`.

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run src/lib/api-client/products` Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/api-client/products/api.ts src/lib/api-client/products/schemas.ts src/lib/api-client/products/api.test.ts
git commit -m "feat: add paged and search product requests"
```

---

### Task 3: Filter, sort and paginate rules, with recorded fixtures

**Files:**

- Create: `src/features/products/model/product.ts`, `src/features/products/model/product-filters.ts`,
  `src/testing/fixtures/products.json`, `src/testing/fixtures/sort-orders.json`
- Test: `src/features/products/model/product-filters.test.ts`

**Interfaces:**

- Produces from `product.ts`: `type Product = { id: number; title: string; description: string; category: string; price: number; images: string[]; thumbnail: string }`,
  `type ProductValues = Omit<Product, 'id' | 'thumbnail'>`,
  `withValues(id: number, values: ProductValues): Product` (thumbnail is `values.images[0] ?? ''`).
- Produces from `product-filters.ts`: `PAGE_SIZE = 10`, `type SortBy = 'title' | 'price'`, `type SortOrder = 'asc' | 'desc'`,
  `type ProductFilters = { q?: string; category?: string; minPrice?: number; maxPrice?: number; sortBy?: SortBy; order?: SortOrder; page: number }`,
  `normalizeSearch(q: string | undefined): string`, `filterProducts(products: Product[], filters: ProductFilters): Product[]`,
  `sortProducts(products: Product[], sortBy?: SortBy, order?: SortOrder): Product[]` (no `sortBy` means ascending id),
  `paginate<T>(items: T[], page: number): { rows: T[]; total: number; page: number; pageCount: number }`.

- [ ] **Step 1: Record the fixtures from the live API, once**

Write a throwaway script in the scratchpad (not committed) that logs in as `emilys`, saves the 194 products from
`/auth/products?limit=0` with only the 7 `Product` fields to `src/testing/fixtures/products.json`, and saves the id order
of `/auth/products?limit=0&sortBy={title|price}&order={asc|desc}` to `src/testing/fixtures/sort-orders.json` as
`{ "title-asc": number[], "title-desc": [...], "price-asc": [...], "price-desc": [...] }`. Send a `User-Agent` header:
DummyJSON refuses some default ones with 403.
Check: `products.json` has 194 entries, and each order has 194 ids.

- [ ] **Step 2: Write the failing tests**

```ts
test.each(['title-asc', 'title-desc', 'price-asc', 'price-desc'] as const)(
    '%s matches DummyJSON',
    (key) => {
        const [sortBy, order] = key.split('-') as [SortBy, SortOrder];
        expect(sortProducts(products, sortBy, order).map((p) => p.id)).toEqual(
            sortOrders[key],
        );
    },
);
test('no sort keeps ascending id', () => {
    /* shuffled input comes back in id order */
});
test('search matches the title only, in any letter case', () => {
    const rows = filterProducts(products, { q: '  PHONE ', page: 1 });
    expect(rows.length).toBe(8);
    expect(rows.every((p) => p.title.toLowerCase().includes('phone'))).toBe(
        true,
    );
});
test('category and price range apply together, bounds included', () => {
    /* minPrice 10, maxPrice 20 keeps 10 and 20 */
});
test('a minimum above the maximum gives no rows, not an error', () => {
    /* [] */
});
test('normalizeSearch trims and lower-cases, and spaces alone are no search', () => {
    expect(normalizeSearch('  Phone ')).toBe('phone');
    expect(normalizeSearch('   ')).toBe('');
    expect(normalizeSearch(undefined)).toBe('');
});
test('paginate clamps a page past the end to the last page', () => {
    expect(paginate(range(21), 9)).toMatchObject({
        page: 3,
        pageCount: 3,
        total: 21,
        rows: [20],
    });
});
test('deleting the only row on the last page lands on the previous page', () => {
    expect(paginate(range(20), 3)).toMatchObject({ page: 2, pageCount: 2 });
});
test('an empty list is page 1 of 1 with no rows', () => {
    expect(paginate([], 4)).toEqual({
        rows: [],
        total: 0,
        page: 1,
        pageCount: 1,
    });
});
```

`range(n)` is `[0, 1, ..., n - 1]`. Read the fixtures with JSON imports.

- [ ] **Step 3: Run them to see them fail**

Run: `npx vitest run src/features/products/model` Expected: FAIL, modules not found.

- [ ] **Step 4: Implement `product.ts` and `product-filters.ts`**

`filterProducts` uses `normalizeSearch` for the title.

- [ ] **Step 5: Run them to see them pass**

Run: `npx vitest run src/features/products/model && npm run lint` Expected: PASS, and no lint error for `model/`.

- [ ] **Step 6: Commit**

```bash
git add src/features/products/model/product.ts src/features/products/model/product-filters.ts src/features/products/model/product-filters.test.ts src/testing/fixtures/products.json src/testing/fixtures/sort-orders.json
git commit -m "feat: add the product filter, sort and pagination rules"
```

---

### Task 4: Local changes, the request choice and the list builder

**Files:**

- Create: `src/features/products/model/local-changes.ts`, `src/features/products/model/list-request.ts`,
  `src/features/products/model/product-list.ts`
- Test: one `.test.ts` next to each

**Interfaces:**

- Consumes: Task 3's types and functions.
- Produces:
    - `type LocalChange = { kind: 'created'; product: Product } | { kind: 'edited'; product: Product } | { kind: 'deleted' }`,
      `type LocalChanges = Record<number, LocalChange>`,
      `applyLocalChanges(products: Product[], changes: LocalChanges): Product[]`: drops deleted and edited ids from
      `products`, then appends every `created` and `edited` product. The filters decide which of them belong.
    - `type ListRequest = { kind: 'page'; category?: string; sortBy?: SortBy; order?: SortOrder; page: number } | { kind: 'search'; q: string } | { kind: 'all' }`,
      `chooseListRequest(filters: ProductFilters, hasLocalChanges: boolean): ListRequest`.
    - `type ListResponse = { kind: 'page'; products: Product[]; total: number } | { kind: 'full'; products: Product[] }`,
      `type ProductListPage = { rows: Product[]; total: number; page: number; pageCount: number }`,
      `buildProductList(response: ListResponse, filters: ProductFilters, changes: LocalChanges): ProductListPage`.

- [ ] **Step 1: Write the failing tests**

`list-request.test.ts`, one case per row of ADR 00007's "Server pages where possible" table:

```ts
test.each([
    [
        { page: 2, sortBy: 'price', order: 'asc' },
        false,
        { kind: 'page', page: 2, sortBy: 'price', order: 'asc' },
    ],
    [
        { page: 1, category: 'beauty' },
        false,
        { kind: 'page', page: 1, category: 'beauty' },
    ],
    [
        { page: 1, q: ' Phone ', category: 'beauty' },
        false,
        { kind: 'search', q: 'phone' },
    ],
    [{ page: 1, q: '   ' }, false, { kind: 'page', page: 1 }],
    [{ page: 1, minPrice: 10 }, false, { kind: 'all' }],
    [{ page: 1 }, true, { kind: 'all' }],
    [{ page: 1, q: 'phone' }, true, { kind: 'search', q: 'phone' }],
])('%o with local changes %s asks for %o', (filters, changed, expected) => {
    expect(
        chooseListRequest({ ...filters } as ProductFilters, changed),
    ).toEqual(expected);
});
```

`local-changes.test.ts`: deleted ids disappear; an edited product replaces the original once; created products are
appended; an edited product missing from `products` (a search result that didn't contain it) is appended.

`product-list.test.ts`:

- A `page` response with no changes passes rows and the server's `total` through, with `pageCount = ceil(total / 10)`.
- A `full` response is changed, filtered, sorted and paginated, and the total counts only matches.
- **The brief's scenario, as a rule:** with `category: 'beauty'`, editing a beauty product to `category: 'furniture'`
  removes it from the rows and lowers the total by one.
- A `page` response while changes exist (shown until the full list arrives): deleted rows are removed, edited rows
  replaced, rows that no longer match the page's category removed, and `total` lowered by the number removed.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/features/products/model` Expected: the three new files FAIL.

- [ ] **Step 3: Implement the three modules**

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run src/features/products/model` Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/products/model/local-changes.ts src/features/products/model/local-changes.test.ts src/features/products/model/list-request.ts src/features/products/model/list-request.test.ts src/features/products/model/product-list.ts src/features/products/model/product-list.test.ts
git commit -m "feat: add the local changes rule and choose each list request"
```

---

### Task 5: The local changes store, and log-out

**Files:**

- Create: `src/features/products/stores/local-changes-store.ts`, `src/app/log-out.ts`
- Test: `src/features/products/stores/local-changes-store.test.ts`, `src/app/log-out.test.ts`

**Interfaces:**

- Consumes: `LocalChange`, `LocalChanges` (Task 4), `queryClient` (Task 1), `setAccessToken` (`src/lib/auth.ts`).
- Produces from the store:
    - Hooks: `useLocalChanges(): LocalChanges`, `useLocalChange(id: number): LocalChange | undefined`,
      `useIsSaving(id: number): boolean`.
    - Functions for use outside React: `getLocalChange(id: number): LocalChange | undefined`,
      `recordChange(id: number, change: LocalChange | null): LocalChange | undefined` (returns the previous entry; `null`
      removes it), `startSaving(id: number): boolean` (`false` if a write for `id` is already in progress),
      `finishSaving(id: number): void`, `takeCreatedId(): number` (-1, then -2, ...), `resetLocalChanges(): void`.
- Produces: `logOut(): void` from `src/app/log-out.ts`.

- [ ] **Step 1: Write the failing tests**

Store: `recordChange` returns the previous entry and `null` removes it; `startSaving` refuses a second call for the
same id until `finishSaving`, and allows other ids; `takeCreatedId` returns -1, -2, -3; `resetLocalChanges` empties
the changes and the saving set, and restarts created ids at -1. Call `resetLocalChanges()` in `beforeEach`.

Log-out:

```ts
test('logOut clears the token, the query cache and the local changes', () => {
    setAccessToken('t');
    queryClient.setQueryData(['products', 'all'], []);
    recordChange(1, { kind: 'deleted' });
    logOut();
    expect(getAccessToken()).toBeNull();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(getLocalChange(1)).toBeUndefined();
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/features/products/stores src/app` Expected: FAIL.

- [ ] **Step 3: Implement the store with Zustand's `create`, and `logOut`**

Changes are replaced, never mutated, so selectors see a new object. The saving set is a `Record<number, true>` or a new
`Set` on each change, for the same reason.

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run src/features/products/stores src/app && npm run lint` Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/products/stores/local-changes-store.ts src/features/products/stores/local-changes-store.test.ts src/app/log-out.ts src/app/log-out.test.ts
git commit -m "feat: keep the session's product changes in a store, cleared on log-out"
```

---

### Task 6: Queries, the test fake and `useProductList`

**Files:**

- Create: `src/testing/fake-dummyjson.ts`, `src/testing/render-with-query.tsx`,
  `src/features/products/api/query-keys.ts`, `src/features/products/api/get-products.ts`,
  `src/features/products/api/get-product.ts`, `src/features/products/api/get-categories.ts`,
  `src/features/products/hooks/use-product-list.ts`
- Test: `src/features/products/hooks/use-product-list.test.tsx`, `src/features/products/api/get-product.test.tsx`,
  `src/features/products/api/get-categories.test.tsx`

**Interfaces:**

- Consumes: Tasks 1 to 5.
- Produces:
    - `createFakeDummyJson(products?: Product[]): FakeDummyJson` with
      `{ fetch: typeof fetch; requests: string[]; failNext(method: string, pathStart: string, status: number | null): void }`.
      `requests` holds `"GET /auth/products?limit=10&skip=0"` style entries. It serves every route in Tasks 2 and 7,
      including `/auth/products/categories`. It answers 401 without a Bearer token, 404 for unknown ids (including 195),
      `{ id: 195, ...body }` for create, the **original** product merged with the body for PATCH, and
      `{ ...product, isDeleted: true }` for delete. Its search matches title or description. `null` status means a
      network failure. It defaults to `fixtures/products.json`.
    - `renderHookWithQuery(hook, options?: { client?: QueryClient })`: `renderHook` inside a `QueryClientProvider` with
      a fresh `createQueryClient()`; returns the `renderHook` result plus `client`.
    - `productKeys = { all: ['products'], page: (r) => ['products', 'page', { category, sortBy, order, page }], search: (q) => ['products', 'search', { q }], full: () => ['products', 'all'], detail: (id) => ['products', 'detail', id] }`,
      `categoryKeys = { all: ['categories'] }`.
    - `useListQuery(request: ListRequest)`: `useQuery` for that request. Its data is a `ListResponse`: `page`
      requests give `{ kind: 'page' }`, and `search` and `all` requests both give `{ kind: 'full' }`. Each query
      function's return type is written with the model's `Product`, so TypeScript reports it when the client's and the
      model's `Product` stop matching (ADR 00005).
      `placeholderData` keeps the previous data only when both the previous and the new request are `page` requests, or
      when the previous is `page` and the new is `all` (the "current page with the change applied" case).
    - `usePrefetchFullList(): () => void`, for forms and the delete dialog to call when they open.
    - `useProduct(id: number): { product?: Product; isPending: boolean; notFound: boolean; error: Error | null }`.
      Reads the store first: `created` or `edited` returns that product, `deleted` is not found. A negative id that isn't
      in the store is not found without a request. Otherwise it queries `detail`, and a 404 is `notFound`.
    - `useCategories()`: `useQuery` with `staleTime` and `gcTime` both `Infinity`.
    - `useProductList(filters: ProductFilters): { data?: ProductListPage; isPending: boolean; isError: boolean; error: Error | null; refetchFailed: boolean; isPlaceholderData: boolean }`.
      `refetchFailed` is TanStack's `isRefetchError`: rows stay, with a notice.

- [ ] **Step 1: Write the fake and the render helper**

Stub `fetch` with `vi.stubGlobal('fetch', fake.fetch)` in each test file, set a token with `setAccessToken('t')`, and
reset the store in `beforeEach`.

- [ ] **Step 2: Write the failing tests** in `use-product-list.test.tsx`

Freshness uses `vi.useFakeTimers({ toFake: ['Date'] })` and `vi.setSystemTime`; retention also fakes `setTimeout`.
Focus is `act(() => focusManager.setFocused(false))` then `setFocused(true)`.

```ts
test('the default view asks DummyJSON for one page');            // requests == ['GET /auth/products?limit=10&skip=0']
test('a category view asks for that category's page');
test('a title search loads every result and counts only title matches', async () => {
    // q: 'phone' → one request to /auth/products/search?q=phone&limit=0, total 8
});
test('Phone and phone share one request');                       // rerender with ' Phone ', no second request
test('changing the price range on a search sends no request');
test('a price range loads the full list once');
test('no request within 10 s for the same key, one on the next focus after that', async () => {
    // focus at 9 s: requests unchanged; focus at 11 s: one more request, rows still shown meanwhile
});
test('an unused entry is removed after 5 minutes');             // unmount, advance 300_001 ms, client.getQueryData(key) undefined
test('a failed background refetch keeps the rows', async () => {
    // after first load, failNext('GET', '/auth/products', 503) ×3, focus at 11 s → data kept, refetchFailed true
});
test('with nothing cached, a failure is the error state');       // isError true, data undefined
test('a page past the end is clamped');                          // page: 99 → data.page === pageCount
test('requests carry the Bearer token to /auth routes');         // the fake answers 401 otherwise; data loads
test('after a local change the full list is used, and the current page shows the change meanwhile');
test('if the full list fails after a local change, the list shows the error state');
test('usePrefetchFullList loads the full list once, and a list view that needs it then sends no request');
```

`get-product.test.tsx`: a server product loads by id; an edited product comes from the store with no request; a deleted
one is not found with no request; `-1` that isn't in the store is not found with no request; a 404 is `notFound`.

`get-categories.test.tsx`: one request; still cached after unmount and 10 minutes; a focus after 1 minute sends nothing.

- [ ] **Step 3: Run them to see them fail**

Run: `npx vitest run src/features/products` Expected: the new files FAIL.

- [ ] **Step 4: Implement keys, queries and `useProductList`**

`useProductList` reads `useLocalChanges()`, calls `chooseListRequest(filters, Object.keys(changes).length > 0)`, runs
`useListQuery`, and builds the page with `buildProductList`, memoised on the response, filters and changes.

- [ ] **Step 5: Run them to see them pass**

Run: `npx vitest run src/features/products && npm run lint` Expected: PASS, and `hooks/` doesn't import TanStack Query.

- [ ] **Step 6: Commit**

```bash
git add src/testing/fake-dummyjson.ts src/testing/render-with-query.tsx src/features/products/api/query-keys.ts src/features/products/api/get-products.ts src/features/products/api/get-product.ts src/features/products/api/get-product.test.tsx src/features/products/api/get-categories.ts src/features/products/api/get-categories.test.tsx src/features/products/hooks/use-product-list.ts src/features/products/hooks/use-product-list.test.tsx
git commit -m "feat: load the product list from server pages where possible"
```

---

### Task 7: Optimistic create, edit and delete

**Files:**

- Create: `src/features/products/api/save-product.ts`
- Test: `src/features/products/api/save-product.test.tsx`

**Interfaces:**

- Consumes: the store (Task 5), `withValues` (Task 3), `addProduct`, `updateProduct`, `deleteProduct` (API client),
  `renderHookWithQuery`, `createFakeDummyJson` (Task 6).
- Produces: `useCreateProduct(options?: WriteCallbacks<ProductValues>)`,
  `useUpdateProduct(options?: WriteCallbacks<{ id: number; values: ProductValues }>)`,
  `useDeleteProduct(options?: WriteCallbacks<number>)`, each returning TanStack's `useMutation` result.
  `WriteCallbacks<V> = { onSuccess?: (variables: V) => void; onError?: (error: Error, variables: V) => void }`. They go
  on `useMutation` itself, not on `mutate()`, so they still run after the form has unmounted. The toast and "Try again"
  wiring comes with the pages.

Every write is one `async` function run by `useMutation`:

```text
startSaving(id) is false   → throw `new Error('This product is already being saved.')`, nothing recorded
previous = recordChange(id, change)
created this session       → finishSaving(id); done, no request
await the request          → on failure: recordChange(id, previous), finishSaving(id), rethrow
finishSaving(id)           (the response is ignored)
```

Create takes its id from `takeCreatedId()`. Edit stores `withValues(id, values)`, and keeps `kind: 'created'` for a
created product. Delete of a created product records `null`.

- [ ] **Step 1: Write the failing tests**

```ts
test('the brief scenario: an edited product leaves the filtered list and stays out after a refetch', async () => {
    // useProductList({ category: 'beauty', page: 1 }) and useUpdateProduct together;
    // edit a beauty product's category to 'furniture' → it leaves the rows at once;
    // advance past 10 s and focus → a refetch happens (requests grew) and the product is still absent, total right
});
test('a create shows at once and sends POST /auth/products/add');
test('a failed edit restores the product');                        // failNext('PATCH', '/auth/products/1', 500)
test('a failed delete brings the product back');
test('one product's failed write keeps another's success');      // edit 1 succeeds, edit 2 fails → 1 stays edited
test('editing or deleting a created product sends no request');
test('a second write to the same product is refused while the first runs'); // one PATCH in requests, second rejects
test('deleting from a server page fills the page up and lowers the total by one'); // 10 rows, total 193
test('onError receives the typed values after the caller unmounted');
test('a write offline fails at once and rolls back');            // failNext(..., null)
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/features/products/api/save-product.test.tsx` Expected: FAIL.

- [ ] **Step 3: Implement the three hooks** with one shared helper for the flow above.

- [ ] **Step 4: Run the whole suite**

Run: `npm run lint && npm test && npm run build` Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/features/products/api/save-product.ts src/features/products/api/save-product.test.tsx
git commit -m "feat: save product changes optimistically, rolling back only the failed product"
```

---

### Task 8: README, and ADR 00007's checklist

**Files:**

- Modify: `README.md`, `.ADL/00007-data-layer.md` (the Confirmation checkboxes only)

- [ ] **Step 1: Write the README sections**

"Data fetching and caching": freshness, the refetching policy and retention as three separate items, with the values
from Global Constraints, the three ways the list loads and why. "Local changes": the store, optimistic writes and
rollback, negative ids, and **"Changes are kept only for this session. DummyJSON doesn't save them, so a page refresh
loses them."** Link ADR 00007 for the reasons.

- [ ] **Step 2: Tick the ADR's checklist**

Tick each Confirmation item that a test from Tasks 3 to 7 covers. Leave the two hand checks unticked; they need pages.
Keep the status `proposed`, and set `date` to the day of the edit.

- [ ] **Step 3: Verify and commit**

Run: `npm run format:check` Expected: PASS.

```bash
git add README.md .ADL/00007-data-layer.md
git commit -m "docs: describe the data layer in the README"
```
