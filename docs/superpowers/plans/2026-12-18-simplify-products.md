# Simplify the products feature (api, hooks, stores, model) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove wrappers, duplicates and workarounds in `src/features/products` without changing any behaviour.

**Architecture:** A refactor only. Every existing test must pass unchanged, except the one store test whose return value
is removed (Task 3) and one new `pageInfo` test (Task 1). No public hook changes its name or result.

**Tech Stack:** React 19, TypeScript 6, TanStack Query 5.108, Zustand 5, Vitest 5.

**Spec:** `.ADL/00007-data-layer.md` (status `proposed`; it must stay `proposed`). The behaviour it describes is the
contract; this plan changes only how the code expresses it.

## Global Constraints

- Behaviour is unchanged: same requests, same query keys (as hashed by TanStack), same rows, totals and page numbers.
- Hook naming rule in `src/features/products/api/`: one hook per file, named `use` + PascalCase(file name).
- Folder import rules (ADR 00003, eslint-plugin-boundaries) and the TanStack `no-restricted-imports` rule must pass.
- Commit on `development`. Never stage `docs/` or `.superpowers/`.
- Verify each task with: `npx tsc -b`, `npx eslint src/features/products src/app`, `npx vitest run src/features/products src/app`.
  Before the final commit also `npm test`, `npm run build`, `npx prettier --check .`.

## Precondition

The hook renames (`useGetCategories`, `useGetProduct`, `useGetProducts`, `usePrefetchProducts`, `save-change.ts`,
`create-/update-/delete-product.ts`) are staged but not committed. They must be committed first, as
`refactor: name each products API hook after its file`, so this plan's commits start from a clean tree.

## Review Focus

1. A search query key built from an un-normalised `q` would split `Phone` and `phone` into two requests: only
   `chooseListRequest` may build a search request, and it normalises (pinned by `Phone and phone share one request`).
2. A page request with `category: undefined` must hash to the same key and compare equal in `isSamePage` as one without
   the field (pinned by `the default view asks DummyJSON for one page` and the four "previous server page" tests).
3. The own-page fix-up must still drop an edited product that left the category, and still never add created products
   (pinned by `editing a product so it leaves the category removes it from the list` and `a page response kept while a
created product is added and deleted stays as served`).
4. A failed write must restore exactly the entry from before it, also for a created product (pinned by `a failed
create removes the product from the list`, `a failed edit restores the product`, `one product's failed write keeps
another's success`).
5. The prefetch and the list must share one full-list key and request (pinned by `usePrefetchProducts loads the full
list once, and a list view that needs it then sends no request`).

---

### Task 1: Model: request/response types together, page numbers without a fake array

**Files:**

- Modify: `src/features/products/model/list-request.ts`
- Modify: `src/features/products/model/product-list.ts`
- Modify: `src/features/products/model/product-filters.ts`
- Modify: `src/features/products/api/get-products.ts` (import path of `ListResponse` only)
- Test: `src/features/products/model/product-filters.test.ts`

**Interfaces:**

- Produces: `ListResponse` exported from `model/list-request.ts` (moved from `product-list.ts`, unchanged).
  `ProductListPage` stays in `product-list.ts`.
- Produces: `pageInfo(total: number, page: number): { page: number; pageCount: number }` in `model/product-filters.ts`.

- [ ] **Step 1: Write the failing test** in `product-filters.test.ts`, next to the `paginate` tests:

```ts
test('pageInfo clamps the page and has at least one page', () => {
    expect(pageInfo(21, 9)).toEqual({ page: 3, pageCount: 3 });
    expect(pageInfo(0, 4)).toEqual({ page: 1, pageCount: 1 });
    expect(pageInfo(20, 0)).toEqual({ page: 1, pageCount: 2 });
});
```

- [ ] **Step 2: Run it.** `npx vitest run src/features/products/model/product-filters.test.ts` → FAIL, `pageInfo` is
      not exported.

- [ ] **Step 3: Implement.**
    - `pageInfo` holds the clamp and page-count arithmetic that `paginate` has now; `paginate` calls it.
    - In `product-list.ts`, delete `pageNumbers` (it builds `Array.from({ length: total })` only to call `paginate`) and
      use `pageInfo` in both places.
    - In the own-page branch of `buildProductList`, keep the loop that drops deleted products and swaps in edited ones,
      but replace the hand-written category check with `filterProducts(rows, filters)`. On the view's own page `q` is
      empty and there is no price range (otherwise `chooseListRequest` would not have picked a page), so only the category
      applies, as now.
    - In `chooseListRequest`, build the page request as one literal,
      `{ kind: 'page', page, category, sortBy, order }`, instead of three `if` assignments. `exactOptionalPropertyTypes`
      is off, the key factory destructures the fields, TanStack's hash drops `undefined`, and the tests use `toEqual`.
    - Move `ListResponse` to `list-request.ts`, so the request and its response live together and `api/get-products.ts`
      no longer imports from `product-list.ts`.

- [ ] **Step 4: Verify.** The three commands from Global Constraints → all pass; `product-list.test.ts`,
      `list-request.test.ts` and `use-product-list.test.tsx` pass unchanged.

- [ ] **Step 5: Commit.**

```bash
git add src/features/products/model src/features/products/api/get-products.ts
git commit -m "refactor: compute page numbers directly and keep list request and response together"
```

### Task 2: API: one definition per query, no pass-through loaders

**Files:**

- Modify: `src/features/products/api/query-keys.ts`
- Modify: `src/features/products/api/get-products.ts`
- Modify: `src/features/products/api/prefetch-products.ts`
- Modify: `src/features/products/api/get-product.ts`

**Interfaces:**

- Consumes: `ListResponse` from `model/list-request.ts` (Task 1).
- Produces: `productKeys = { page(request: PageRequest), search(q: string), full, detail(id: number) }`, where `full` is
  the constant `['products', 'all'] as const` (was a no-argument function). `productKeys.all` is removed: nothing uses
  it. `categoryKeys` unchanged.
- Produces: `fullListQuery: ListQuery` exported from `get-products.ts`, replacing `fullListOptions`;
  `usePrefetchProducts` calls `client.query(fullListQuery)`.

- [ ] **Step 1: Run the api and hook tests** to record the baseline:
      `npx vitest run src/features/products/api src/features/products/hooks` → all pass.

- [ ] **Step 2: Implement.**
    - `productKeys.search` stops calling `normalizeSearch`: its only caller passes the `q` that `chooseListRequest`
      already normalised. `query-keys.ts` then no longer imports `product-filters.ts`.
    - In `get-products.ts`, inline `loadSearch` and `loadAll` into `listQuery`; keep `loadPage`, which does real work.
      Define `fullListQuery` as a plain `ListQuery` object (not `queryOptions`, whose typed key and context don't assign
      to `ListQuery`), and return it from the `'all'` case, so the full list's key and function are written once. Drop
      the `queryOptions` import. The `ListQuery` type keeps every query function returning `Promise<ListResponse>`,
      which is the ADR 00005 type check the file comment describes.
    - In `get-product.ts`, delete `loadProduct` and write the query function as
      `({ signal }): Promise<Product> => getProduct(id, signal)`, keeping the model return type.

- [ ] **Step 3: Verify.** The three commands from Global Constraints → all pass, in particular `Phone and phone share
one request` and `usePrefetchProducts loads the full list once, ...`.

- [ ] **Step 4: Commit.**

```bash
git add src/features/products/api
git commit -m "refactor: define each products query once and drop pass-through loaders"
```

### Task 3: Store and writes: roll back to the entry already read

**Files:**

- Modify: `src/features/products/stores/local-changes-store.ts`
- Modify: `src/features/products/api/save-change.ts`
- Test: `src/features/products/stores/local-changes-store.test.ts`

**Interfaces:**

- Produces: `recordChange(id: number, change: LocalChange | null): void` (was returning the previous entry).

- [ ] **Step 1: Change the test.** Rename `recordChange returns the previous entry and null removes it` to
      `recordChange sets an entry and null removes it`, asserting through `getLocalChange`:

```ts
recordChange(1, { kind: 'deleted' });
expect(getLocalChange(1)).toEqual({ kind: 'deleted' });
recordChange(1, null);
expect(getLocalChange(1)).toBeUndefined();
```

- [ ] **Step 2: Implement.** `saveChange` already reads `current = getLocalChange(id)` right before recording, in the
      same synchronous step, so `previous` always equals `current`. Roll back with `recordChange(id, current ?? null)` and
      make `recordChange` return `void`.

- [ ] **Step 3: Verify.** The three commands from Global Constraints → all pass, in particular the rollback tests named
      in Review Focus 4 and `src/app/log-out.test.ts`. Then `npm test`, `npm run build`, `npx prettier --check .`.

- [ ] **Step 4: Commit.**

```bash
git add src/features/products/stores src/features/products/api/save-change.ts
git commit -m "refactor: roll a failed write back to the entry read before it"
```

## Left as they are, on purpose

- One file per write hook (`create-`, `update-`, `delete-product.ts`) over `save-change.ts`: the naming rule just chosen.
- The `useRef` guard in `useCreateProduct`: TanStack's mutation `scope` queues a second create instead of refusing it,
  which would make two products.
- `useIsSaving`: only tests use it today, but the pages need it to disable Save while a write runs.
- The session marker in `saveChange`, and `Math.max(1, page)` in `loadPage`: they guard log-out and a page below 1.
- `hooks/use-product-list.ts`: already one request choice, one query and one memoised build.
