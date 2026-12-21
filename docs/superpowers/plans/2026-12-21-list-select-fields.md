# List Requests With `select` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The three list requests ask DummyJSON for only the fields the list uses, so the full list shrinks from about
44 KB to about 5 KB compressed (306 KB to 35 KB raw).

**Architecture:** A `ProductSummary` (id, title, category, price, thumbnail) joins `Product` in the API client and in
`model/`. `getProducts`, `getProductPage` and `searchProducts` send `select` and parse summaries. The list's model
functions and `ProductRow` work on summaries. The details page and the forms keep the full `Product` from `getProduct`,
which doesn't use `select`. The local changes keep full products, and a full product is also a summary.

**Tech Stack:** React 19, TypeScript, Zod 4, TanStack Query, Vitest.

**Spec:** this plan's Goal and Global Constraints, from the conversation of 2026-12-21. ADR 00005 left `select` out but
named the way to add it: "If it's ever needed, that method gets its own return type." Task 1 records the decision as
ADR 00018.

## Global Constraints

- Fields: `id`, `title`, `category`, `price`, `thumbnail`. `select` gets these without `id`, which DummyJSON always
  sends, derived from the schema: `title,category,price,thumbnail`, encoded by `URLSearchParams` as
  `title%2Ccategory%2Cprice%2Cthumbnail`. Measured on 2026-12-21: DummyJSON honours it, encoded too, on `/auth/products`,
  `/auth/products/category/{slug}`, `/auth/products/search` (which still matches descriptions) and with `sortBy`/`order`.
- `getProduct`, the writes and their schemas stay unchanged.
- No UI change, so nothing in Figma and no story changes beyond what the type check asks for.
- `model/` can't import `lib/` (ADR 00003): `ProductSummary` exists in both, and `products-query.ts` makes TypeScript
  compare them, as it does for `Product` (ADR 00005).
- No code change before the user has chosen option B in ADR 00018 and accepted the record (Task 1).
- Commit on `main`, don't push. The hook runs lint, the format check and the tests; also run
  `npx tsc -b` and `npm run build` before committing.

## Review Focus

1. The details page opened from the list still shows the description and every image: they come from `getProduct`, not
   from the list row (Task 2, browser check).
2. Editing a product that was already edited in this session opens the form with its description and images: the local
   change keeps the full product (existing `edit-product.test.tsx`; Task 2 runs the whole suite).
3. A product created in this session shows in a filtered list and on its details page (existing `products.test.tsx` and
   `product-details` route tests).
4. A real DummyJSON list answer, which now has no `description` or `images`, passes the schema (Task 2, Step 1).
5. A search still lists only title matches, although DummyJSON also matches descriptions (existing
   `use-products.test.tsx` "a title search loads every result and counts only title matches").

---

### Task 1: Record the decision as ADR 00018

**Files:**

- Create: `.ADL/00018-list-requests-select-fields.md`
- Modify: `.ADL/README.md` (index row), `.ADL/00005-api-client.md` and `.ADL/00007-data-layer.md` (a clearly marked note
  each, after acceptance)

- [ ] **Step 1: Write the record with the `/adr` skill**

Title: "Ask DummyJSON for only the list's fields with `select`". Status `proposed`. Options: A. no `select`, rely on
compression (today); B. `select` on the three list requests, with a `ProductSummary` type (recommended); C. `select` on
every product request (rejected: the details page and the forms need every field). Facts: the sizes in the Goal, the
routes checked in Global Constraints, and ADR 00007's table (7 fields, 17.7 KB, measured 2026-12-17). It doesn't
supersede ADR 00005: it takes the path that record named.

- [ ] **Step 2: Ask the user to decide, then to accept**

Follow the skill: the user picks the option, reads the record and says whether it is `accepted`. Stop the plan here if
they don't choose B.

- [ ] **Step 3: Add the notes and commit**

In ADR 00005 under the `select` bullet, and in ADR 00007 under the size table: `> Note (2026-12-21): the list requests
use select since ADR 00018.`

```bash
git add .ADL/
git commit -m "docs: record ADR 00018, ask DummyJSON for only the list's fields"
```

### Task 2: Send `select` on the list requests and parse summaries

**Files:**

- Modify: `src/lib/api-client/products/schemas.ts`, `src/lib/api-client/products/api.ts`
- Modify: `src/features/products/model/product.ts`, `local-changes.ts`, `list-request.ts`, `product-filters.ts`,
  `product-list.ts`
- Modify: `src/features/products/hooks/use-product-details.ts`,
  `src/features/products/components/product-details/product-details.tsx` (and its stories if the type check asks)
- Modify: `src/testing/fake-dummyjson.ts`
- Modify: `README.md` ("Key assumptions" and "How the list loads")
- Test: `src/lib/api-client/products/api.test.ts`

**Interfaces:**

- Produces, in `schemas.ts`: `productSummarySchema = productSchema.pick({ id, title, category, price, thumbnail })`
  (mask in this order: it sets the order of `select`); `productListSchema = z.object({ products:
z.array(productSummarySchema) })`, which `productPageSchema` keeps extending; `export type ProductSummary`.
- Produces, in `model/product.ts`: `ProductSummary = Pick<Product, 'id' | 'title' | 'category' | 'price' |
'thumbnail'>`; `ProductRow<P extends ProductSummary = ProductSummary> = P & { status?: ProductStatus; saving?: true }`.
  The list, the actions and the delete dialog use `ProductRow`; the details page uses `ProductRow<Product>`.
- Changes in `model/`: `ListResponse` carries `ProductSummary[]`; `applyLocalChanges(products: ProductSummary[],
changes: LocalChanges): ProductSummary[]`; `filterProducts` and `sortProducts` take and return `ProductSummary[]`;
  `withStatus(rows: ProductSummary[], ...)` in `product-list.ts`.

- [ ] **Step 1: Write the failing tests in `api.test.ts`**

Add `const summary = { id: 1, title: 'Mascara', category: 'beauty', price: 9.99, thumbnail: 'https://x.dev/a.png' };`
and `const SELECT = 'select=title%2Ccategory%2Cprice%2Cthumbnail';`.

- "getProducts loads the whole list": `toEqual([summary])`, path `` `/auth/products?limit=0&${SELECT}` ``.
- "the list and the writes drop the facts": `getProducts()` gives `[summary]`.
- "getProductPage asks for one sorted page": result `{ products: [summary], total: 194 }`, path
  `` `/auth/products?limit=10&skip=20&sortBy=price&order=desc&${SELECT}` ``.
- "getProductPage uses the category route": path `` `/auth/products/category/home-decoration?limit=10&skip=0&${SELECT}` ``.
- "searchProducts loads every result and encodes the text": path `` `/auth/products/search?q=a%26b+%231+50%25&limit=0&${SELECT}` ``.
- New:

```ts
test.each([
    ['getProducts', () => getProducts(), [summary]],
    [
        'getProductPage',
        () => getProductPage({ skip: 0, limit: 10 }),
        { products: [summary], total: 1 },
    ],
    ['searchProducts', () => searchProducts('mascara'), [summary]],
])(
    '%s accepts products with only the selected fields',
    async (_, load, expected) => {
        respond({ products: [summary], total: 1 });
        expect(await load()).toEqual(expected);
    },
);
```

- [ ] **Step 2: Run them and make sure they fail**

Run: `npx vitest run src/lib/api-client/products/api.test.ts`
Expected: the five changed tests FAIL on the path or on the extra `description`/`images`; the three new ones FAIL with
`ApiError` (the schema still requires `description` and `images`).

- [ ] **Step 3: Change the schemas and `api.ts`**

In `api.ts`: `const LIST_FIELDS = Object.keys(productSummarySchema.shape).filter((key) => key !== 'id').join(',');`
with a comment that DummyJSON always sends `id`. `getProducts` builds its query with `URLSearchParams({ limit: '0',
select: LIST_FIELDS })`; `getProductPage` sets `select` after `order`; `searchProducts` adds `select` after `limit`.

- [ ] **Step 4: Change the model types, then the type check**

Apply the Interfaces block. Run: `npx tsc -b`. Expected: no errors. Each error points at code that read a full field
from a list row or passed a list row where a full product is needed: give it `ProductRow<Product>` only if it is the
details page, otherwise use summary fields.

- [ ] **Step 5: Run the API tests, then the whole suite**

Run: `npx vitest run src/lib/api-client/products/api.test.ts`, then `npm test`
Expected: the API tests PASS. The whole suite FAILS in the tests that compare exact list URLs (`products.test.tsx`,
`use-products.test.tsx`, `product-writes.test.tsx`, `delete-product.test.tsx`, `signed-out-requests.test.tsx`,
`edit-product.test.tsx`), each by the extra `&select=…`.

- [ ] **Step 6: Leave `select` out of the fake API's request log**

In `fakeFetch` in `fake-dummyjson.ts`, delete `select` from `url.searchParams` before `path` is built, so the log and
the `hold`/`failNext` matching ignore it. Comment: the fake returns every field, and the schemas drop the ones that
weren't selected, as they would with DummyJSON; `api.test.ts` checks that `select` is sent.

Run: `npm test`. Expected: all PASS.

- [ ] **Step 7: Update the README**

"Key assumptions", first bullet: the full list is about 5 KB compressed, because the list asks only for the fields it
shows (ADR 00018). "How the list loads": one sentence that the three list requests send
`select=title,category,price,thumbnail`, and the details page and the forms load the whole product.

- [ ] **Step 8: Check in the running app**

With `npm run dev` on port 5173: sign in by putting a real token (from `POST /auth/login` with `curl`) into
`sessionStorage` `catalog.accessToken` and a name into `catalog.userName`, never by typing the demo password. With
Playwright: the default list and a price range (`/?minPrice=10`) show images, titles, categories and prices, and their
requests carry `select`; a product's details page shows its description and gallery. Save screenshots in
`.playwright-mcp/`.

- [ ] **Step 9: Verify and commit**

Run: `npx tsc -b`, `npm run lint`, `npm run format:check`, `npm run build`. Expected: all clean.

```bash
git add src/ README.md
git commit -m "perf: ask DummyJSON for only the fields the list shows"
```
