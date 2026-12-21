# Security Audit Fix (Page Count) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A huge `total` from the API can no longer freeze the tab on the product list (audit finding F-7e62f98a61).

**Architecture:** Two layers, as the audit proposes. First, `getPageNumbers` builds its handful of numbers directly
instead of looping over every page, so its cost no longer depends on `pageCount`. Second, the product page schema rejects
a `total` that is not a whole number from 0 to 1,000,000, so such a response becomes an `ApiError` and the list shows its
error state.

**Tech Stack:** React 19, TypeScript, Zod 4, Vitest.

**Spec:** `docs/security/2026-12-20-security-audit.md` (finding 1), with `THREAT-MODEL.md` (principal P2, invariant I8).

## Global Constraints

- The pagination looks and behaves the same for every real input: same numbers, same gaps, same order. No change to
  `pagination.tsx`, its stories or Figma (the component's look doesn't change, so the Figma-first rule has nothing to
  update).
- `total` bound: `z.number().int().nonnegative().max(1_000_000)`. DummyJSON has 194 products, so this cannot reject a
  real response (assumption: the catalog stays far below a million).
- No new packages. Commit on `main`, don't push. The hook runs lint, the format check and the
  tests; also run `npx tsc -b` before each commit.

## Review Focus

1. The page is past the end or below 1 (the URL said `page=99` and the route hasn't corrected it yet): the output must
   match the old function's (Task 1, oracle test covers page 0 to pageCount + 2).
2. `pageCount` is 1, 2 or 3, where the edges and the neighbours overlap: no duplicate numbers, no gap between
   consecutive numbers (Task 1, oracle test).
3. The single-page gap rule (page 4, or page pageCount − 3) still shows the page instead of `…` (Task 1, oracle test).
4. A `total` so large that `pageCount ± 1` equals `pageCount` in floating point (1e300): no duplicates, returns at once
   (Task 1, large-count test).
5. A fractional or negative `total` from the API: rejected as an `ApiError`, not turned into a fractional page count
   (Task 2).

---

### Task 1: Build the page numbers without a loop over every page

**Files:**

- Modify: `src/components/ui/pagination/get-page-numbers.ts`
- Create: `src/components/ui/pagination/get-page-numbers.test.ts`

**Interfaces:**

- Consumes: nothing new.
- Produces: `getPageNumbers(page: number, pageCount: number): (number | null)[]`, same signature and same results as
  today; `pagination.tsx:68` keeps calling it unchanged.

- [ ] **Step 1: Write the tests**

In `get-page-numbers.test.ts`, copy today's loop body into a local `slowPageNumbers(page, pageCount)` as the oracle.

```ts
test('matches the old loop for every page of up to 30 pages', () => {
    for (let pageCount = 1; pageCount <= 30; pageCount++) {
        for (let page = 0; page <= pageCount + 2; page++) {
            expect(getPageNumbers(page, pageCount)).toEqual(
                slowPageNumbers(page, pageCount),
            );
        }
    }
});

test('the example in the doc comment', () => {
    expect(getPageNumbers(10, 20)).toEqual([1, null, 9, 10, 11, null, 20]);
});

test('a huge page count returns at once', () => {
    const start = performance.now();
    expect(getPageNumbers(1, 1e9)).toEqual([1, 2, null, 1e9]);
    expect(performance.now() - start).toBeLessThan(100);
    expect(getPageNumbers(1, 1e300)).toEqual([1, 2, null, 1e300]);
    expect(getPageNumbers(1e300, 1e300)).toEqual([1, null, 1e300]);
    expect(getPageNumbers(5e8, 1e9)).toEqual([
        1,
        null,
        5e8 - 1,
        5e8,
        5e8 + 1,
        null,
        1e9,
    ]);
});
```

The 1e9 case comes first so that, against the old code, the test fails on the time limit after a few seconds instead of
reaching 1e300 and hanging.

- [ ] **Step 2: Run them and make sure only the large-count test fails**

Run: `npx vitest run src/components/ui/pagination/get-page-numbers.test.ts`
Expected: the first two PASS; "a huge page count returns at once" FAILS on `toBeLessThan(100)`.

- [ ] **Step 3: Rewrite `getPageNumbers` in `get-page-numbers.ts`**

Collect the candidates 1, `pageCount`, `page - 1`, `page`, `page + 1`, plus 2 when `page === 4` and `pageCount - 1`
when `page === pageCount - 3`. Keep those in `[1, pageCount]`, remove duplicates (a `Set`), sort ascending, then walk
the sorted list once, pushing `null` before any number that isn't the previous number + 1. Keep the doc comment and the
"single gap" comment. Cost is constant in `pageCount`.

- [ ] **Step 4: Run the pagination tests**

Run: `npx vitest run src/components/ui/pagination`
Expected: PASS, including `pagination.test.tsx`.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/pagination/get-page-numbers.ts src/components/ui/pagination/get-page-numbers.test.ts
git commit -m "fix: build the page numbers without looping over every page"
```

### Task 2: Bound `total` in the product page schema

**Files:**

- Modify: `src/lib/api-client/products/schemas.ts:25`
- Test: `src/lib/api-client/products/api.test.ts`

**Interfaces:**

- Consumes: the existing `respond(body)` helper and `getProductPage` in `api.test.ts`.
- Produces: `productPageSchema.total` as `z.number().int().nonnegative().max(1_000_000)`; the `total: number` type is
  unchanged.

- [ ] **Step 1: Write the failing test**

Next to "getProductPage asks for one sorted page":

```ts
test.each([1e300, 1_000_001, -1, 2.5])(
    'getProductPage rejects a total of %s',
    async (total) => {
        respond({ products: [], total });
        await expect(
            getProductPage({ skip: 0, limit: 10 }),
        ).rejects.toMatchObject({
            name: 'ApiError',
            status: 200,
        });
    },
);
```

Match the argument shape to the existing `getProductPage` calls in the file.

- [ ] **Step 2: Run it and make sure it fails**

Run: `npx vitest run src/lib/api-client/products/api.test.ts -t "rejects a total"`
Expected: 4 FAIL (the promise resolves).

- [ ] **Step 3: Change `total` in `schemas.ts`**

`total: z.number().int().nonnegative().max(1_000_000)`, with a one-line comment: the cap keeps a broken or hostile
response from asking for billions of pages, and lies far above DummyJSON's 194 products.

- [ ] **Step 4: Run the whole suite and the type check**

Run: `npm test` and `npx tsc -b`
Expected: all PASS, no type errors (the fake API in `src/testing/fake-dummyjson.ts:182` sends a real count, so the
integration tests are unaffected).

- [ ] **Step 5: Commit**

```bash
git add src/lib/api-client/products/schemas.ts src/lib/api-client/products/api.test.ts
git commit -m "fix: reject a product page whose total isn't a whole number up to a million"
```
