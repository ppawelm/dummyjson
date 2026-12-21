# Simpler `useProductFilters` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 270-line `src/features/products/hooks/use-product-filters.ts` with a version that reads the URL
through `useSearchParams`, keeps only the field text the URL can't hold, and applies typing with one debounced effect.

**Architecture:** The URL is the only source of the filters, the sorting and the page. A small `draft` state holds what
the four fields show when it says more than the URL: text still being typed, a trailing space, or a wrong price range.
Two pure functions move to `model/filters.ts`. The `useBlocker` watcher, the queue of own URL writes, the `latestForm`
ref and the `target` filters all go.

**Tech Stack:** React 19.3 (`useEffectEvent`), React Router 8.5 data mode (`useSearchParams`, `useNavigation`), Vitest,
React Compiler.

**Spec:** this plan. The request was: "`use-product-filters.ts` (270 lines) is the hardest file in the repo. It uses
`useBlocker` only to watch navigation, sets state during render, and keeps a queue of its own URL writes. Have the
simpler version ready: `useSearchParams` as the source of truth plus a debounced callback, about 60 lines."

## What the simpler version gives up

`setSearchParams` builds on the URL of the last render (React Router's `lib/dom/lib.js`, `useSearchParams`). The old
hook's queue and blocker existed only to cover the moments when the router has moved and React hasn't rendered it yet.
The new version doesn't cover them. Five tests in `use-product-filters.test.tsx` pin exactly those moments and are
deleted:

| Deleted test                                                          | What a user would see instead                                                                                                                 |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `two changes in one go are both kept`                                 | Only the second change applies. ADR 00004 already accepts this: "several filter changes at once have to be made in a single call".            |
| `a choice that arrives while a newer one is on its way loses nothing` | Two choices made before the first one renders: only the second applies. That takes two clicks within a few milliseconds.                      |
| `a link pressed right before the typed title applies is followed`     | A link clicked within a few milliseconds of the 300 ms pause ending is ignored, and has to be clicked again. This is the case from `ffbf0ad`. |
| `correctPage does not stop a link pressed right before it`            | The same, for the page correction. In the app the correction runs in an effect, which React flushes before the next click.                    |
| `correctPage does not undo a choice made just before it`              | The same moment. It can't happen in the app, for the same reason.                                                                             |

Two tests change:

- `correctPage neither applies nor loses what is being typed` becomes `correctPage waits while a title is typed`. While
  text is typed and not applied yet, `correctPage` does nothing. The typed title changes the list and goes to page 1 a
  moment later anyway.
- `the filters and the functions stay the same while the URL does` keeps its check for `filters` and `sort` only. The
  functions now change with each key press. ProductList re-renders on each key press, which is cheap for 10 to 50 rows.

**What stays:** setting state during render. When a new history entry arrives, the draft is dropped unless the URL
already says the same. These are the six lines of React's documented "adjusting state when a prop changes" pattern.
Without them, either Back shows the newer category in the field, or the field briefly shows the old value. That happens
because the router renders its update in a transition, after the click's own render.

The README's "Typing a title or a price" section stays true as written. No ADR changes.

## Global Constraints

- Only `use-product-filters.ts` reads or writes the filters in the URL. The public type `ProductFiltersState` and the
  callers (`src/app/routes/products.tsx`, FilterBar) don't change.
- Typing applies after `TYPING_PAUSE_MS = 300`, and replaces the history entry. Every other change pushes one.
- Any change except the page number goes back to page 1. "Clear filters" keeps the sorting and the page size.
- A wrong price range keeps the URL's prices and shows its message only after the pause.
- Every write passes `preventScrollReset: true`.
- No `useMemo` or `useCallback` (ADR 00017). `useEffectEvent` reads the latest values in the timer.
- `model/` stays plain TypeScript with no npm imports.
- Commit on `main`.

## Review Focus

1. **Keys typed between an applied search and its arrival in the URL.** Typing "red", pausing, then "d" in the same few
   milliseconds that it takes the router to arrive loses the "d". This is accepted and not tested. Check that it doesn't
   happen by hand at a normal typing speed (Task 3, step 4).
2. **A chosen category shows in its field at once**, before the router arrives. Pinned by the new test in Task 2.
3. **Back after a chosen category shows the older category.** Pinned by the existing test `Back puts the old values into the fields`.
4. **A typed title doesn't cancel a page that loads slowly.** Pinned by the existing test `what was typed does not stop a page that loads slowly`.
5. **StrictMode runs the effect twice.** Pinned by the existing `describe.each` over StrictMode.

---

### Task 1: Two pure filter functions in `model/filters.ts`

**Files:**

- Modify: `src/features/products/model/filters.ts`
- Test: `src/features/products/model/filters.test.ts`

**Interfaces:**

- Produces:
    - `filterValues(filters: ProductFilters): FilterFormValues`: the fields for a URL. Absent becomes `''`, and a
      number becomes `String(n)`. This is the body of `formFromUrl`'s `values` today.
    - `applyFilterValues(filters: ProductFilters, values: FilterFormValues, change?: Partial<ProductFilters>): { filters: ProductFilters; priceError?: string }`.
      It applies the trimmed title, the category and the valid prices, then `change`. Empty strings become `undefined`.
      A wrong range keeps `filters`' prices and returns `parsePriceRange`'s error. When the result lists different
      products from `filters` (compare `toSearchParams` with `page: 1` on both), its page is 1. This is `apply` today,
      without the queue.

- [ ] **Step 1: Write the failing tests** in `filters.test.ts`, in a `describe('applyFilterValues')` and one
      `filterValues` test:

```ts
const fields = (v: Partial<FilterFormValues> = {}): FilterFormValues => ({
    search: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    ...v,
});

test('filterValues shows the URL in the fields', () => {
    expect(
        filterValues({ q: 'red', category: 'beauty', minPrice: 5, page: 2 }),
    ).toEqual(fields({ search: 'red', category: 'beauty', minPrice: '5' }));
});

describe('applyFilterValues', () => {
    test('text that makes no difference keeps the page', () => {
        expect(
            applyFilterValues(
                { q: 'red', page: 3 },
                fields({ search: 'red ' }),
            ),
        ).toEqual({ filters: { q: 'red', page: 3 } });
    });
    test('another list starts at page 1, even with a chosen page', () => {
        expect(
            applyFilterValues({ page: 3 }, fields({ search: 'red' }), {
                page: 4,
            }).filters,
        ).toEqual({ q: 'red', page: 1 });
    });
    test('a page in the same list is kept', () => {
        expect(
            applyFilterValues({ page: 3 }, fields(), { page: 4 }).filters,
        ).toEqual({ page: 4 });
    });
    test('a wrong price range keeps the prices and says why', () => {
        expect(
            applyFilterValues(
                { maxPrice: 5, page: 1 },
                fields({ minPrice: '10', maxPrice: '5' }),
            ),
        ).toEqual({
            filters: { maxPrice: 5, page: 1 },
            priceError: "The minimum can't be higher than the maximum.",
        });
    });
    test('empty fields remove the filters and keep sorting and page size', () => {
        expect(
            applyFilterValues(
                {
                    q: 'a',
                    category: 'beauty',
                    minPrice: 1,
                    sortBy: 'price',
                    order: 'asc',
                    pageSize: 20,
                    page: 2,
                },
                fields(),
            ).filters,
        ).toEqual({ sortBy: 'price', order: 'asc', pageSize: 20, page: 1 });
    });
});
```

- [ ] **Step 2: Run them and watch them fail.** Run `npx vitest run src/features/products/model/filters.test.ts`.
      Expected: FAIL, `filterValues` / `applyFilterValues` is not exported.

- [ ] **Step 3: Implement both functions in `filters.ts`** with the signatures above. Import the `FilterFormValues`
      type from `./filter-form`.

- [ ] **Step 4: Run them and watch them pass.** Same command. Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/products/model/filters.ts src/features/products/model/filters.test.ts
git commit -m "refactor: move applying the filter fields into pure functions"
```

### Task 2: Rewrite the hook

**Files:**

- Modify: `src/features/products/hooks/use-product-filters.ts` (whole file)
- Test: `src/features/products/hooks/use-product-filters.test.tsx`

**Interfaces:**

- Consumes: `filterValues`, `applyFilterValues` (Task 1); `parseFilters`, `toSearchParams`, `toProductSort`,
  `fromProductSort` (existing).
- Produces: `useProductFilters(): ProductFiltersState`, with the type unchanged.

- [ ] **Step 1: Change the tests first.**
    - Delete the five tests in the table above.
    - Rename `correctPage neither applies nor loses what is being typed` to `correctPage waits while a title is typed`.
      After `correctPage(3)`, expect `url()` to be `'/?page=99'` and `values.search` to be `'red'`. After 200 ms more,
      expect `url()` to be `'/?q=red'`.
    - In `the filters and the functions stay the same while the URL does`, rename it to `the filters stay the same while
the URL does`, and assert only `filters` and `sort` with `toBe`.
    - Add the test below inside the StrictMode `describe.each`:

```ts
test('a chosen category shows in its field before the URL changes', async () => {
    const page = await open('', options);
    act(() => page.result.current.changeFilters({ category: 'beauty' }));
    // The login check makes the router arrive a few microtasks later.
    expect(page.url()).toBe('/');
    expect(page.result.current.values.category).toBe('beauty');
    await act(async () => {});
    expect(page.url()).toBe('/?category=beauty');
    expect(page.result.current.values.category).toBe('beauty');
});
```

- [ ] **Step 2: Run the file against the old hook.** Run
      `npx vitest run src/features/products/hooks/use-product-filters.test.tsx`. Expected: only the renamed
      `correctPage` test fails, because the old hook writes `/?page=3`. If the new category test also fails, it's still
      worth keeping: it pins the reason for the draft.

- [ ] **Step 3: Replace the hook.** Keep the imports that are still needed, `TYPING_PAUSE_MS`, `emptyValues` and
      `ProductFiltersState` as they are. Delete the rest and write:

```ts
/** The fields, when they say more than the URL: text not applied yet, a trailing space, or a wrong price range. */
type Draft = {
    values: FilterFormValues;
    isTyping: boolean;
    priceError?: string;
};

const toSearch = (filters: ProductFilters) =>
    toSearchParams(filters).toString();

/** The products page's filters, sorting and page. This is the only place that reads or writes them in the URL. */
export function useProductFilters(): ProductFiltersState {
    const [params, setParams] = useSearchParams();
    const { key, pathname } = useLocation();
    const navigation = useNavigation();
    const filters = parseFilters(params);
    const search = toSearch(filters);
    const [draft, setDraft] = useState<Draft | null>(null);

    // Back, Forward or a link shows that entry's values. A write of ours arrives with the fields already matching it.
    const [entryKey, setEntryKey] = useState(key);
    if (entryKey !== key) {
        setEntryKey(key);
        if (
            draft &&
            toSearch(applyFilterValues(filters, draft.values).filters) !==
                search
        ) {
            setDraft(null);
        }
    }

    const values = draft?.values ?? filterValues(filters);
    // While another page loads, this one stays on screen. A write to the URL then would cancel that navigation.
    const isLeaving =
        navigation.location !== undefined &&
        navigation.location.pathname !== pathname;

    function write(
        next: FilterFormValues,
        change: Partial<ProductFilters> = {},
        replace = false,
    ) {
        const applied = applyFilterValues(filters, next, change);
        setDraft({
            values: next,
            isTyping: false,
            priceError: applied.priceError,
        });
        const nextSearch = toSearch(applied.filters);
        if (nextSearch !== search) {
            // It's still the same page, so it must not jump to the top.
            setParams(nextSearch, { replace, preventScrollReset: true });
        }
    }

    const applyTyped = useEffectEvent(() => write(values, {}, true));
    const isTyping = draft?.isTyping === true && !isLeaving;
    useEffect(() => {
        if (!isTyping) {
            return;
        }
        const timer = setTimeout(applyTyped, TYPING_PAUSE_MS);
        return () => clearTimeout(timer);
    }, [isTyping, values]);

    return {
        filters,
        values,
        sort: toProductSort(filters),
        priceError: draft?.priceError,
        changeFilters: (change) => {
            const next = { ...values, ...change };
            if (change.category === undefined) {
                setDraft({
                    values: next,
                    isTyping: true,
                    priceError: draft?.priceError,
                });
            } else {
                write(next);
            }
        },
        changeSort: (sort) => write(values, fromProductSort(sort)),
        changePage: (page) => write(values, { page }),
        changePageSize: (pageSize) => write(values, { pageSize }),
        clearFilters: () => write(emptyValues),
        correctPage: (page) => {
            // A newer view is on its way, or a typed title is about to change the list.
            if (navigation.state === 'idle' && !draft?.isTyping) {
                setParams(toSearch({ ...filters, page }), {
                    replace: true,
                    preventScrollReset: true,
                });
            }
        },
    };
}
```

- [ ] **Step 4: Run the hook's tests.** Same command as step 2. Expected: all PASS, in both StrictMode runs. If
      `correctPage does not stop Back within the list` fails, the router hasn't put the POP into `navigation` before the
      second `act`. Report it, and don't add a ref to fix it.

- [ ] **Step 5: Run the products page tests.** Run `npx vitest run src/app/routes/products.test.tsx`. Expected: all
      PASS, including the tests for page 99, for a wrong price range, and the brief's required integration test.

- [ ] **Step 6: Count the lines.** Run `npx prettier --write` on the hook, then `wc -l` on it. Expected: the function is
      about 70 lines, and the file about 120 with the imports and the unchanged public type, down from 270. Report the
      real number.

- [ ] **Step 7: Commit**

```bash
git add src/features/products/hooks/use-product-filters.ts src/features/products/hooks/use-product-filters.test.tsx
git commit -m "refactor: read the filters with useSearchParams and debounce typing in one effect"
```

### Task 3: Check the whole repo and the running app

**Files:** none, unless a check fails.

- [ ] **Step 1: Lint.** Run `npm run lint`. Expected: no errors. Two rules matter here. `react-hooks` 7.1.1 must accept
      `useEffectEvent`, and `values` as an effect dependency that the effect doesn't read. If it reports
      `set-state-in-render` for `setEntryKey`, stop and report it. Don't silence it.
- [ ] **Step 2: Format and tests.** Run `npm run format:check` and `npm test`. Expected: both pass.
- [ ] **Step 3: Build.** Run `npm run build`. Expected: `tsc -b` and `vite build` succeed.
- [ ] **Step 4: Check in the browser.** With `npm run dev` and Playwright, on `/`:
    - Type "red" at a normal speed. Expected: the URL becomes `/?q=red` once, with no history step.
    - Choose a category, then press Back. Expected: the field shows the old category.
    - Type in the price fields `10` and `5`. Expected: the message appears after the pause.
    - Open a product while text is waiting. Expected: the product opens.

    Signing in with the demo password can stop Playwright's clicks and keys (see memory). If that happens, report it and
    rely on the page tests.

- [ ] **Step 5: Commit** only if a check needed a fix, with a message that names the fix.
