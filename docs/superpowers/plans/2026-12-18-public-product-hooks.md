# Public product hooks in `hooks/` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pages and feature components get products only through seven hooks in `src/features/products/hooks/`:
`useProducts`, `useProduct`, `useCategories`, `useCreateProduct`, `useUpdateProduct`, `useDeleteProduct`, plus the
planned `useProductFilters`.

**Architecture:** Each folder gets one job. `api/` talks to DummyJSON only: queries, mutations, keys and cache
settings. It no longer imports `stores/`. `stores/` holds this session's local changes. `hooks/` combines the two and is
the only folder that pages and components use. The linter enforces both directions.

**Tech Stack:** React 19, TypeScript 6, TanStack Query 5.108, Zustand 5, eslint-plugin-boundaries, Vitest 5.

**Spec:** `.ADL/00007-data-layer.md` (it stays `proposed`), with the folder rules of ADR 00002 and ADR 00003 (both
`accepted`).

## Decisions taken with the user (2026-12-18)

- Both layers have hooks: `api/` has server-only hooks, and `hooks/` has the public hooks that wrap them. TanStack stays
  confined to `lib/`, `app/` and `api/`, so the ADR 00002 rule is unchanged.
- A lint rule enforces that routes and feature components import `hooks/` and `model/`, and never `api/` or `stores/`.
- The full-list prefetch and the per-product saving flag move into the write hooks. `useCreateProduct` and
  `useUpdateProduct` prefetch on mount. `useUpdateProduct` and `useDeleteProduct` return `isSaving` for their product.

## Decisions this plan makes (open to review)

- **Names in `api/`.** The public names are taken, so the server hooks get a `Query` or `Mutation` suffix:
  `useProductsQuery`, `useProductQuery`, `useCategoriesQuery`, `useAddProductMutation`, `useUpdateProductMutation`,
  `useDeleteProductMutation`. `usePrefetchProducts` keeps its name. The rule "hook = `use` + PascalCase(file name)"
  still holds.
- **Writes are split around the request.** Each `api/` mutation hook binds one API-client call (`send`) and takes a
  `run(send, variables)` function from `hooks/`. That function is today's `saveChange`, moved unchanged, so the lock,
  session marker, rollback and skipped request for created products keep their tested code. TanStack's
  `onMutate`/`onError`/`onSettled` pattern was considered. It would need the "skip the request for a created product"
  decision inside `api/`, and the lock and session state passed between three callbacks.
- **The product id moves to the hook.** It becomes `useUpdateProduct(id, callbacks)` with `mutate(values)`, and
  `useDeleteProduct(id, callbacks)` with `mutate()`. Returning `isSaving` for the product requires the id at hook level.
- **Read hooks return plain objects, not TanStack results.** `useCategories` returns `{ categories, isPending, error }`,
  in the same style as `useProduct` and `useProducts`. Components never see a TanStack object from a read.

## Global Constraints

- Behaviour is unchanged, except for the prefetch on mount and `isSaving` above: same requests, keys, rows, totals,
  rollback, session marker and double-create refusal.
- Inside `api/`, each file holds one hook, named `use` + PascalCase(file name). `hooks/` follows the same rule, except
  `save-change.ts`, which holds a helper and no hook.
- `app/log-out.ts` keeps importing `resetLocalChanges` from `stores/`. The new rule covers routes and feature
  components, not `app/`.
- ADR 00007 stays `proposed`. ADR 00002 and 00003 are accepted, so they only get clearly marked dated notes, never
  rewrites.
- Commit on `development`. Never stage `docs/` or `.superpowers/`. Run
  `npx prettier --write` on new plan or workspace files before committing, because the pre-commit hook checks the whole
  tree.
- Verify each task with: `npx tsc -b`, `npx eslint .`, `npx vitest run src/features/products src/app`.

## Review Focus

1. A write refused by the lock or the double-create guard must not unlock another write's product. `saveChange` moves
   unchanged, and `a second write to the same product is refused while the first runs` pins it.
2. Write callbacks must still fire after the form unmounts (`onError receives the typed values after the caller
unmounted`).
3. The prefetch on mount must not send a request when the full list is already cached and fresh. `client.query`
   returns fresh data from the cache. Pin it with a test in Task 2.
4. A created id after a refresh, and a deleted id, must still be "not found" with no request. The `get-product.test`
   cases move to `use-product.test`.
5. After the lint rule lands, `app/log-out.ts` must still pass lint, and a route importing `api/` or `stores/` must
   fail.

---

### Task 1: Reads, with server-only `api/` hooks and public `hooks/`

**Files:**

- Rename with `git mv`:
    - `api/get-products.ts` → `api/products-query.ts`
    - `api/get-product.ts` → `api/product-query.ts`, and its test → `hooks/use-product.test.tsx`
    - `api/get-categories.ts` → `api/categories-query.ts`, and its test → `hooks/use-categories.test.tsx`
    - `hooks/use-product-list.ts` → `hooks/use-products.ts`, and its test → `hooks/use-products.test.tsx`
- Create: `hooks/use-product.ts`, `hooks/use-categories.ts`
- Modify: `api/prefetch-products.ts` (import path only)

**Interfaces:**

- Produces in `api/`:
    - `useProductsQuery(request: ListRequest)` (was `useGetProducts`), and `fullListQuery`.
    - `useProductQuery(id: number, enabled: boolean)`, which returns TanStack's query result and has no store import.
    - `useCategoriesQuery()`.
- Produces in `hooks/`:
    - `useProducts(filters: ProductFilters): ProductList` (was `useProductList`; the `ProductList` type keeps its name).
    - `useProduct(id: number): ProductResult`. It holds the store merge that is now in `get-product.ts`, moved
      unchanged, and calls `useProductQuery(id, change === undefined && isServerId)`. The `ProductResult` type moves with
      it.
    - `useCategories(): { categories?: Category[]; isPending: boolean; error: Error | null }`, with the type inferred
      from `useCategoriesQuery`. `hooks/` may not import the API client's `Category` type.

- [ ] **Step 1: Write the failing test.** In `use-categories.test.tsx`, render `useCategories` instead of
      `useGetCategories`. In `categories are loaded with one request`, assert
      `result.current.categories` has the fixture's length. Point the moved `use-product.test.tsx` and
      `use-products.test.tsx` at `useProduct` and `useProducts`.
- [ ] **Step 2: Run** `npx vitest run src/features/products/hooks`. Expected: FAIL, because the modules don't exist.
- [ ] **Step 3: Implement** the renames and the two new hooks as in Interfaces.
      `grep -rn "features/products/stores" src/features/products/api` must print nothing except test files.
- [ ] **Step 4: Verify** with the Global Constraints commands. Expected: all pass, and the test count is unchanged
      (84).
- [ ] **Step 5: Commit**
      `refactor: give products reads server-only api hooks and public hooks in hooks/`.

### Task 2: Writes, with the store logic in `hooks/` and the request in `api/`

**Files:**

- Create: `api/write.ts`, `api/add-product-mutation.ts`, `api/update-product-mutation.ts`,
  `api/delete-product-mutation.ts`
- Move: `api/save-change.ts` → `hooks/save-change.ts`, keeping only `saveChange` and `ALREADY_SAVING`. `useWrite` and
  `WriteCallbacks` go to `api/write.ts`.
- Move and rewrite: `api/create-product.ts`, `api/update-product.ts` and `api/delete-product.ts` become
  `hooks/use-create-product.ts`, `hooks/use-update-product.ts` and `hooks/use-delete-product.ts`.
- Move: `api/save-change.test.tsx` → `hooks/product-writes.test.tsx`

**Interfaces:**

- `api/write.ts`:
    - `WriteCallbacks<V>`, unchanged.
    - `type Run<V> = (send: () => Promise<unknown>, variables: V) => Promise<void>`.
    - `useWrite<V>(send: (variables: V) => Promise<unknown>, run: Run<V>, callbacks: WriteCallbacks<V>)`, which calls
      `useMutation({ mutationFn: (v) => run(() => send(v), v), onSuccess, onError })`.
- The three `api/` mutation hooks:
    - `useAddProductMutation(run: Run<ProductValues>, callbacks)` sends `addProduct(values)`.
    - `useUpdateProductMutation(id: number, run: Run<ProductValues>, callbacks)` sends `updateProduct(id, values)`.
    - `useDeleteProductMutation(id: number, run: Run<void>, callbacks)` sends `deleteProduct(id)`.
- `hooks/save-change.ts`: `saveChange(id, toChange, send)` takes the `send` it is given. The body is unchanged.
- The three public write hooks:
    - `useCreateProduct(callbacks?: WriteCallbacks<ProductValues>)` returns the mutation. It keeps the ref guard and
      `takeCreatedId`, and prefetches the full list once on mount: `useEffect` calls `usePrefetchProducts()`'s function.
    - `useUpdateProduct(id: number, callbacks?: WriteCallbacks<ProductValues>)` returns `{ ...mutation, isSaving }`, and
      also prefetches on mount.
    - `useDeleteProduct(id: number, callbacks?: WriteCallbacks<void>)` returns `{ ...mutation, isSaving }`.
    - `isSaving` comes from `useIsSaving(id)`.

- [ ] **Step 1: Write the failing tests** in `hooks/product-writes.test.tsx`:
    - Adapt every call to the new signatures: `useUpdateProduct(1).mutateAsync(values)` and
      `useDeleteProduct(1).mutateAsync()`. In `one product's failed write keeps another's success`, use one hook
      instance per product.
    - Add `useUpdateProduct reports isSaving while its write runs`. Hold writes, start `mutateAsync(product1)`, then
      `expect(result.current.isSaving).toBe(true)`. Release, then `expect(result.current.isSaving).toBe(false)`.
    - Add `a write hook prefetches the full list once on mount`. Render `useCreateProduct()`, then `settle()`, then
      `expect(fake.requests).toEqual(['GET /auth/products?limit=0'])`.
    - Add `the prefetch on mount sends nothing when the full list is fresh`. Render a list hook that loaded the full list
      (price range filter), then render `useUpdateProduct(1)` and `settle()`. Expect no new request.
- [ ] **Step 2: Run** `npx vitest run src/features/products/hooks/product-writes.test.tsx`. Expected: FAIL, because the
      modules don't exist.
- [ ] **Step 3: Implement** as in Interfaces. Check that tests counting GET requests still hold, for example the brief
      scenario's `fake.requests.at(-1)`. Fix a test only where the new mount prefetch adds a GET that the test didn't
      expect, and record that as a ledger ruling.
- [ ] **Step 4: Verify** with the Global Constraints commands. Expected: all pass. `ls src/features/products/api`
      shows no `save-change.ts`, and nothing in `api/` imports `stores/` or `hooks/`.
- [ ] **Step 5: Commit**
      `refactor: keep local-change logic in public write hooks and requests in api mutations`.

### Task 3: Lint rules and records

**Files:**

- Modify: `eslint.boundaries.js`
- Modify: `.ADL/00007-data-layer.md` ("Proposed setup" block), and add dated notes to `.ADL/00002-*.md` and
  `.ADL/00003-*.md`

- [ ] **Step 1: Prove the rules are missing.** Create a scratch file `src/app/routes/zz-probe.tsx` that imports
      `useProductsQuery` from `@/features/products/api/products-query` and `getLocalChange` from the store. Run
      `npx eslint src/app/routes/zz-probe.tsx`. Expected: no boundaries error (RED).
- [ ] **Step 2: Add two policies,** after the general ones, because the last matching policy wins:
    - From `route` and `feature-components`, disallow `sameFeature('feature-api', 'feature-stores')` and
      `folders('feature-api', 'feature-stores')`, with the message
      `"Pages and components use the feature's hooks/, not its api/ or stores/."`
    - From `feature-api`, disallow `sameFeature('feature-stores', 'feature-hooks')`, with the message
      `"api/ talks to the server only. Local changes are combined in hooks/."`
- [ ] **Step 3: Run** eslint on the probe. Expected: both imports are errors with those messages. Delete the probe.
      Run `npx eslint .`. Expected: clean, `app/log-out.ts` included.
- [ ] **Step 4: Records.**
    - ADR 00007: update the "Proposed setup" lines for `api/` ("server-only query and mutation hooks; the only place that
      imports TanStack Query") and `hooks/` ("the public hooks pages and components use, combining api/, the store and
      the model"). Status stays `proposed`.
    - ADR 00002 and 00003: add a note in the existing style, `> **Note (2026-12-18):** …`. It states that pages and
      feature components import only the feature's `hooks/` and `model/`, that `api/` doesn't import `stores/` or
      `hooks/`, and that ADR 00007 has the reasons.
- [ ] **Step 5: Verify:** `npm test`, `npm run build`, `npx prettier --check .`.
- [ ] **Step 6: Commit** with `git add eslint.boundaries.js .ADL`:
      `chore: let pages and components use only the products hooks`.
