# Products Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Design the products page in Figma from our own components, then build it so that its URL restores every view.

**Architecture:** Three stages, each ending with the user's approval: Figma (Tasks 1–4), shared components in code
(Tasks 5–8), the page in code (Tasks 9–15). The route stays thin: `useProductFilters` owns the URL and what is being
typed, `ProductList` shows the list in each state, and `DeleteProduct` owns the dialog and its toasts.

**Tech Stack:** Figma Plugin API through `use_figma`, React 19, TypeScript, Tailwind CSS 4, Base UI, TanStack Query,
React Router 8, Zustand, Vitest with Testing Library, Storybook 11.

**Spec:** `docs/superpowers/specs/2026-12-19-products-page-design.md`

## Global Constraints

- Copy all text from the spec's "Text" table exactly, including `…`, `–` (en dash) and straight apostrophes. The count has
  no full stop.
- Figma file key: `RzpYL4s3ZIFirMr1mCqTjc`. Never edit the "Sketches (draft)" or "Architecture (draft)" pages, or an ADR.
- In Figma, bind colors, spacing, corners and text styles to the existing variables and `Draft/…` styles. No raw values
  where a variable exists.
- Load `figma-use` before each `use_figma` call, plus `figma-generate-library` for components (Tasks 1–3) or
  `figma-generate-design` for screens (Task 4).
- Before changing UI code, follow the Storybook server's steps: `npx storybook skills component-docs --mcp`, then
  `npx storybook skills write-stories --mcp`.
- npm only, and no new dependencies. Temporary files stay on E:.
- Commit on `main`. Don't push. Run `npx tsc -b` before each commit: the hook runs lint, the
  format check and all tests, but not the types or the build.
- Ports 5173 and 6006 already have servers running. Reuse them and don't stop them.
- Never send a request to the real DummyJSON, and never sign in with `emilyspass` in Playwright. Fake `fetch`, and set
  `catalog.accessToken` in `sessionStorage`.
- Read `.claude/skills/build-page/pitfalls.md` first. Code names keep `logOut`, `onLogOut` and `/login`.

## Review Focus

1. Typing a title and choosing a category within 300 ms: both apply, and nothing typed is lost (Task 10).
2. Pausing after a space, as in "red " before "lipstick": the space stays in the field (Task 10).
3. Back, or leaving the page, right after typing: the delayed change must not pull the user back (Task 10).
4. Deleting the only product on the last page: the new last page shows, and the URL matches it (Task 14).
5. Deleting with an expired session: the login page must not also say that the product was put back (Task 13).

---

## Stage 2: Figma

### Task 1: Shared parts

**Figma:** Page parts `76:451`, Forms `76:447`, Table `133:706`

**Interfaces:**

- Produces: `App header` (`74:397`) with "Sign out" on phones; `Price range` (`71:408`) with `State=Default | Invalid` for
  both sizes; `Table` (`122:205`) with `State=Updating` for both viewports. Record the node IDs for Tasks 2–4.

- [ ] **Step 1:** Save a named version of the file, "Before the products page", with `save_file_version`. Screenshot the
      three component sets and the sketch `2:2`.
- [ ] **Step 2:** `App header`, phone, signed in (`74:383`): replace the user icon with the outline `Button`, `Size=Phone`,
      "Sign out". In the desktop variant (`74:364`), change "emilys" to "Emily".
- [ ] **Step 3:** Rewrite the note `74:363`: it says that signing out on phones is still open. New text: "On every page except
      login. Its content is at most 1280 px wide, like the page below it. Phones show no name, so Sign out fits at 320 px."
- [ ] **Step 4:** `Price range`: keep both variants as `State=Default`, and add `State=Invalid` at both sizes. Both inputs use
      `State=Invalid`, with the error text style of an invalid `Field` below: "The minimum can't be higher than the maximum."
- [ ] **Step 5:** `Table`: add `State=Updating` for both viewports, from `State=Default`. The rows or cards have 50% opacity,
      and the headings don't. Show 5 rows in both `State=Loading` variants, like the code.
- [ ] **Step 6:** Screenshot the whole of each page. Expected: nothing overlaps or is cut off, and the older variants look as
      before.

### Task 2: Filter bar, product table and product card

**Figma:** Product parts `76:453`

**Interfaces:**

- Consumes: `Price range` and `Table` states (Task 1).
- Produces: `Product table` (`123:1031`) with `State=Updating` for both viewports, and `Filter bar` (`75:361`) with these
  values of `State`: Desktop, Tablet, Phone, Phone open, Desktop price error, Phone price error, Desktop categories failed,
  Phone categories failed.

- [ ] **Step 1:** In the existing `Filter bar` variants, change "groceries" to "Groceries" and "Price, asc" to "Price, low to
      high".
- [ ] **Step 2:** Add `State=Tablet`, 720 px wide: Title, Category and Price on the first row, "Sort by" and "Clear filters" on
      the second, 16 px apart, as the code wraps at 768 px.
- [ ] **Step 3:** Add the two price error variants with `Price range` `State=Invalid`, a minimum of 10 and a maximum of 5. On
      the phone, the panel is open and the button says "Filters (1)".
- [ ] **Step 4:** Add the two categories variants: the category is "All categories", with the muted hint "Could not load the
      categories." under it and a link `Button` "Try again" below the hint.
- [ ] **Step 5:** `Product table`: add `State=Updating` for both viewports, and change the category badges to "Groceries".
- [ ] **Step 6:** `Product card` (`75:608`): put the badge next to the title, as in the code and in `Product table`. Change the
      category to "Groceries".
- [ ] **Step 7:** Check by script that the new variants keep the links to the component properties their neighbors have.
      Screenshot the whole page.

### Task 3: Product list and delete

**Figma:** Product parts `76:453`

**Interfaces:**

- Consumes: Tasks 1–2, `Pagination` (`74:500`), `Alert` (`74:219`), `Empty state` (`74:334`), `Confirm dialog` (`74:283`),
  `Toast` (`74:245`).
- Produces: component set `Product list` with `Size=Desktop | Phone` and
  `State=Default | Loading | Updating | No match | Load error | Refresh failed`.

- [ ] **Step 1:** Add "Block / Product list". Build `State=Default`, 960 px and 358 px wide: the count in muted text, the
      `Product table`, the `Pagination`, with `space/md` between them. Use these products, in this order:

    | Title                         | Category   | Price   | Badge  |
    | ----------------------------- | ---------- | ------- | ------ |
    | Banana Bread                  | Groceries  | $1.25   | New    |
    | Essence Mascara Lash Princess | Beauty     | $9.99   |        |
    | Eyeshadow Palette with Mirror | Beauty     | $19.99  |        |
    | Powder Canister               | Beauty     | $14.99  |        |
    | Red Lipstick                  | Beauty     | $10.99  | Edited |
    | Red Nail Polish               | Beauty     | $8.99   |        |
    | Calvin Klein CK One           | Fragrances | $49.99  |        |
    | Chanel Coco Noir Eau De       | Fragrances | $129.99 |        |
    | Dior J'adore                  | Fragrances | $89.99  |        |
    | Dolce Shine Eau de            | Fragrances | $69.99  |        |

    The count is "Showing 1–10 of 195 products", and there are 20 pages.

- [ ] **Step 2:** Derive the other states:

    | State          | Differences from Default                                                                       |
    | -------------- | ---------------------------------------------------------------------------------------------- |
    | Loading        | "Loading products…", `Product table` `Loading`, no pagination                                  |
    | Updating       | "Loading products…", `Product table` `Updating`                                                |
    | No match       | "No products", `Product table` `Empty`, no pagination                                          |
    | Load error     | No count, `Empty state` `Load error` in the same bordered box as an empty table, no pagination |
    | Refresh failed | A warning `Alert` between the count and the table, with the text from the spec                 |

- [ ] **Step 3:** Add "Block / Delete product" with instances, not a component: the dialog for Apple and for a created
      product, and the three toasts. Intro: "The confirm dialog and toasts with this feature's texts. It has no look of its own."
- [ ] **Step 4:** Correct the `Confirm dialog` note that says focus returns to the button that opened it: after a confirmed
      delete it goes to the count. Search every component page for other text these tasks made wrong.
- [ ] **Step 5:** Check by script that everything except layout frames is an instance, and that no text is cut off. Screenshot
      the whole page.

### Task 4: Products page

**Figma:** new page "Products (draft)", after "Login (draft)"

**Interfaces:**

- Consumes: everything from Tasks 1–3, `Page header` (`74:432`), and the structure of "Login (draft)" (`166:3`).

- [ ] **Step 1:** Create the page with the sections of the login page: Introduction, Sketch, Changed since the sketch, Main
      decisions, Screens. Write them for someone who hasn't seen the repo.
- [ ] **Step 2:** Clone `2:2` into the Sketch section. Don't edit the clone.
- [ ] **Step 3:** Fill in "Changed since the sketch" and "Main decisions" from the spec's lists, one line each with its reason.
- [ ] **Step 4:** Build 24 screens named `Products / <State> / Desktop` (1280 px wide) and `Products / <State> / Phone` (390 px),
      one row for each state in the spec's "States" table. Each has `App header`, the info `Alert`, `Page header` (no back link,
      "New product" with the plus icon), `Filter bar` and `Product list`. Side padding: 24 px, and 16 px on phones. Gaps: `space/lg`
      between the parts.
    - The screen is as tall as its content, and at least 800 px, or 844 px on phones.
    - Filters active: groceries, no minimum, 5 as the maximum, "Price, low to high", "Showing 1–10 of 18 products". Rows: Lemon
      $0.79, Green Chili Pepper $0.99, Water $0.99, Banana Bread $1.25 (New), Green Bell Pepper $1.29, Cucumber $1.49, Apple
      $1.99, Red Onions $1.99, Soft Drinks $1.99, Potatoes $2.29. Two pages.
    - Wrong price range and Categories failed use the matching `Filter bar` states, with the panel open on phones.
    - The dialog covers the page with the same overlay as in the code. Toasts sit 16 px from the bottom, at the right on
      desktop and across the width on phones.
- [ ] **Step 5:** Add `Products / Default / Tablet` at 768 px with `Filter bar` `State=Tablet`.
- [ ] **Step 6:** Next to each row, add the state's name and its focus and screen reader behavior from the spec.
- [ ] **Step 7:** Screenshot each row and the whole page. Check the text against the spec, and look for overlaps, cut-off text
      and detached instances. Confirm that `2:2` on the Sketches page is unchanged.

**Review of the stage:** one reviewer checks Tasks 1–4 together, including the notes on every component page.

**Stop:** send the user the link to the page and wait for their approval. If they change something, update the spec too.

---

## Stage 3: Shared components in code

First commit the design and this plan: `docs: add the products page design and plan`.

### Task 5: App header

**Files:** modify `src/components/layouts/app-header/app-header.tsx`, its stories and its tests.

**Interfaces:**

- Produces: `AppHeader({ homeTo, userName?, onLogOut? })`. "Sign out" shows at every size when `onLogOut` is given, with or
  without `userName`. The name and its icon show from `md` up, only with `userName`.

- [ ] **Step 1: Write the failing tests**

```tsx
test('someone without a stored name can still sign out', async () => {
    const onLogOut = vi.fn();
    render(<AppHeader homeTo="/" onLogOut={onLogOut} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onLogOut).toHaveBeenCalledOnce();
    expect(screen.queryByText('Signed in as')).not.toBeInTheDocument();
});

test('signed out shows no button', () => {
    render(<AppHeader homeTo="/" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
```

- [ ] **Step 2:** Run `npx vitest run src/components/layouts/app-header`. Expected: FAIL on the first test.
- [ ] **Step 3:** Change the component. The border stays full width, and the content gets `mx-auto w-full max-w-7xl`. Replace the
      doc comment's two outdated sentences. Change "emilys" to "Emily" in the stories and tests, and add a `NoName` story.
- [ ] **Step 4:** Run the tests. Expected: PASS. Compare the stories with Figma at 320, 390 and 1280 px, and check that nothing
      overflows at 320 px.
- [ ] **Step 5:** Commit: `feat: let people sign out on phones`
- [ ] **Step 6:** Bring three example texts in stories in line with Figma: "Try again" instead of "Retry" in
      `empty-state.stories.tsx`, the new notice in `alert.stories.tsx`, and "New product" in `page-header.stories.tsx`. Commit:
      `docs: match the story texts to the products design`

### Task 6: The app's layout and the user's name

**Files:**

- Modify: `src/lib/auth.ts`, `src/features/auth/hooks/use-login.ts`, `src/app/app-layout.tsx`, `src/app/root-layout.tsx`
- Delete: `src/components/layouts/app-shell/`
- Test: `src/lib/auth.test.ts`, `src/app/app-layout.test.tsx`, `src/app/routes/login.test.tsx`

**Interfaces:**

- Consumes: `AppHeader` (Task 5), `Toaster` from `components/ui/toast`.
- Produces: `getUserName(): string | null` and `setUserName(name: string | null): void` in `lib/auth.ts`, under the key
  `catalog.userName`. `setAccessToken(null)` also clears the name. Both keep the in-memory copy when storage fails, like the
  token. Every page after login is inside `<main>` with `mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6`.

- [ ] **Step 1: Write the failing tests**

```tsx
// auth.test.ts
test('clearing the token also clears the name', () => {
    setAccessToken('t');
    setUserName('Emily');
    expect(sessionStorage.getItem('catalog.userName')).toBe('Emily');
    setAccessToken(null);
    expect(getUserName()).toBeNull();
    expect(sessionStorage.length).toBe(0);
});

// app-layout.test.tsx
test('the header shows who is signed in, and its logo leads to the products', async () => {
    setAccessToken('t');
    setUserName('Emily');
    renderApp('/products/new');
    expect(await screen.findByText('Emily')).toBeTruthy();
    expect(
        screen
            .getByRole('link', { name: 'Product Catalog' })
            .getAttribute('href'),
    ).toBe('/');
});
```

In `login.test.tsx`, add to the existing successful login test: `expect(getUserName()).toBe('Emily')`, with `firstName:
'Emily'` in the faked response.

- [ ] **Step 2:** Run `npx vitest run src/lib/auth.test.ts src/app`. Expected: FAIL on the new checks.
- [ ] **Step 3:** Implement. `useLogin` saves `firstName` after the token. `AppLayout` uses `AppHeader` with the name read when it
      renders. `RootLayout` puts `Toaster` around `Outlet`, inside `LinkProvider`. Delete `AppShell` and the `links` array.
- [ ] **Step 4:** Run the same command, then `npm run lint` and `npx tsc -b`. Expected: PASS. Screenshot `/` and `/products/new` at
      320 and 1920 px with a fake token.
- [ ] **Step 5:** Commit: `feat: use the app header on every page after login`

### Task 7: Updating state for Table

**Files:** modify `src/components/ui/table/table.tsx`, `table-mobile.tsx`, their stories and tests.

**Interfaces:**

- Produces: `Table` prop `updating?: boolean`, "The rows are from before and new ones are loading: they're faded and can't be
  used. Ignored while `loading`."

- [ ] **Step 1: Write the failing tests,** for the table and, with `setViewport('phone')`, for the cards:

```tsx
test('while updating, the rows are inert and the headings still work', async () => {
    const onSortChange = vi.fn();
    renderTable({ updating: true, onSortChange });
    const body = screen.getByText('Ada').closest('tbody');
    expect(body).toHaveAttribute('inert');
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onSortChange).toHaveBeenCalledOnce();
});
```

Use the test file's own helper and its first row's name. On phones, the `ul` is `inert` and `aria-busy`.

- [ ] **Step 2:** Run `npx vitest run src/components/ui/table`. Expected: FAIL on the new tests.
- [ ] **Step 3:** Set `inert` and `opacity-50` on `tbody`, and on the `ul` on phones, when `updating && !loading`.
- [ ] **Step 4:** Run the tests. Expected: PASS. Add an `Updating` story, compare it with Figma at 390 and 1280 px, and run axe on
      it.
- [ ] **Step 5:** Commit: `feat: add an updating state to Table`

### Task 8: Focus after a confirmed dialog

**Files:** modify `src/components/ui/dialog/dialog.tsx`, `src/components/ui/confirm-dialog/confirm-dialog.tsx` and its tests, and
`src/components/ui/toast/toast.tsx`.

**Interfaces:**

- Produces: `finalFocus?: () => HTMLElement | true` on `Dialog` and `ConfirmDialog`, passed to Base UI's `Popup`. "Where focus
  goes when it closes. `true`, the default, is where it was before."

- [ ] **Step 1: Write the failing test**

```tsx
test('finalFocus decides where focus goes after closing', async () => {
    function Example() {
        const [open, setOpen] = useState(false);
        const target = useRef<HTMLParagraphElement>(null);
        return (
            <>
                <button onClick={() => setOpen(true)}>Open</button>
                <p ref={target} tabIndex={-1}>
                    Target
                </p>
                <ConfirmDialog
                    {...props}
                    open={open}
                    onOpenChange={setOpen}
                    onConfirm={() => setOpen(false)}
                    finalFocus={() => target.current ?? true}
                />
            </>
        );
    }
    render(<Example />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await userEvent.click(
        await screen.findByRole('button', { name: 'Delete' }),
    );
    await waitFor(() => expect(screen.getByText('Target')).toHaveFocus());
});
```

`props` are the test file's shared props. Add a second test: without `finalFocus`, focus returns to "Open".

- [ ] **Step 2:** Run `npx vitest run src/components/ui/confirm-dialog src/components/ui/dialog`. Expected: FAIL on the first new
      test, PASS on the second.
- [ ] **Step 3:** Pass the prop through, and mention it in both doc comments. Run again. Expected: PASS.
- [ ] **Step 4:** Commit: `feat: let a dialog choose where focus goes when it closes`
- [ ] **Step 5:** In `toast.tsx`, make the close button 44 px on phones (it's 36 px), with a margin that keeps the icon where it is.
      Commit: `fix: make the toast's close button easier to tap`

**Stop:** show the user the stories next to their Figma nodes and wait for their approval.

---

## Stage 4: The page in code

### Task 9: Page size and status in the data layer

**Files:** modify `model/product-filters.ts`, `model/list-request.ts`, `model/product-list.ts`, `model/product.ts`,
`api/products-query.ts`, `api/query-keys.ts`, `hooks/use-products.ts` and their tests, all in `src/features/products/`.

**Interfaces:**

- Produces:
    - `PAGE_SIZES = [10, 20, 50] as const`, `type PageSize = (typeof PAGE_SIZES)[number]`, and `pageSize?: PageSize` on
      `ProductFilters`. `PAGE_SIZE` stays as the default.
    - `pageInfo(total, page, pageSize = PAGE_SIZE)` and `paginate(items, page, pageSize = PAGE_SIZE)`.
    - `PageRequest` has `pageSize: PageSize`, always set, also in the query key and in `isSamePage`.
    - `type ProductRow = Product & { status?: ProductStatus }`. `ProductListPage.rows` is `ProductRow[]`, and `status` is set only
      for created (`'new'`) and edited (`'edited'`) products.
    - `useProducts` returns `ProductListResult`, renamed from `ProductList`, which is now the component's name.

- [ ] **Step 1: Write the failing tests**

```ts
// use-products.test.tsx
test('a page size of 20 asks for 20 rows and has its own cache entry', async () => {
    const { result } = renderList({ pageSize: 20, page: 2 });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(fake.requests).toEqual(['GET /auth/products?limit=20&skip=20']);
    expect(result.current.data).toMatchObject({ page: 2, pageCount: 10 });
    expect(result.current.data?.rows).toHaveLength(20);
});

// product-list.test.ts
test('rows say what was created or edited, on a full list and on a server page', () => {
    const changes: LocalChanges = {
        [-1]: { kind: 'created', product: { ...first, id: -1 } },
        [first.id]: { kind: 'edited', product: first },
    };
    const full = buildProductList(
        { kind: 'full', products: [first, second] },
        { page: 1 },
        changes,
    );
    expect(full.rows.map((row) => row.status)).toEqual([
        'new',
        'edited',
        undefined,
    ]);
});
```

`first` and `second` are two products from the fixtures. Add the same check for the view's own server page (an edited row),
and one that another view's page has no statuses.

Also: "removing a price limit keeps rows on screen". From `{ category: 'groceries', maxPrice: 5 }`, rerender with `{ category: 'groceries' }` while the answer is held back. `data` is defined, with the groceries from the full list, and `isPlaceholderData` is true. "Clearing a search shows no rows until the answer arrives" stays as it is today.

- [ ] **Step 2:** Run `npx vitest run src/features/products`. Expected: FAIL on the new tests.
- [ ] **Step 3:** Implement. A full response says whether it holds all products or a search's matches, and `placeholderData` also
      keeps the first kind, unless the new request is a search. Update the expected requests in `list-request.test.ts` with `pageSize: 10`. No other existing test
      changes its meaning.
- [ ] **Step 4:** Run the same command, then `npx tsc -b`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: support page sizes and mark changed products in the list`

### Task 10: Filters in the URL

**Files:**

- Create: `src/features/products/model/filters.ts`, `filters.test.ts`, `src/features/products/hooks/use-product-filters.ts`,
  `use-product-filters.test.tsx`
- Modify: `src/features/products/model/filter-form.ts`

**Interfaces:**

- Consumes: `ProductFilters`, `PageSize` (Task 9), `FilterFormValues`.
- Produces:
    - In `filter-form.ts`: `sortOptions` starts with `{ value: 'default', label: 'Default order' }`.
    - In `filters.ts`, the functions below.
    - `useProductFilters()`, with the result below. `filters` comes from the URL, and `values` is what the fields show.

```ts
// model/filters.ts
parseFilters(params: URLSearchParams): ProductFilters;
toSearchParams(filters: ProductFilters): URLSearchParams;
parsePriceRange(
    min: string,
    max: string,
): { minPrice?: number; maxPrice?: number } | { error: string };
toProductSort(filters: ProductFilters): ProductSort;
fromProductSort(sort: ProductSort): Pick<ProductFilters, 'sortBy' | 'order'>;

// hooks/use-product-filters.ts
type ProductFiltersState = {
    filters: ProductFilters;
    values: FilterFormValues;
    sort: ProductSort;
    priceError?: string;
    changeFilters: (change: Partial<FilterFormValues>) => void;
    changeSort: (sort: ProductSort) => void;
    changePage: (page: number) => void;
    changePageSize: (pageSize: PageSize) => void;
    clearFilters: () => void;
    /** Replaces the page in the URL, when it was past the end. */
    correctPage: (page: number) => void;
};
```

- [ ] **Step 1: Write the failing model tests**

```ts
const parse = (search: string) => parseFilters(new URLSearchParams(search));

test.each([
    ['', { page: 1 }],
    ['q=red+lip', { q: 'red lip', page: 1 }],
    [
        'category=groceries&maxPrice=5',
        { category: 'groceries', maxPrice: 5, page: 1 },
    ],
    ['sortBy=price', { sortBy: 'price', order: 'asc', page: 1 }],
    [
        'sortBy=price&order=desc&page=2',
        { sortBy: 'price', order: 'desc', page: 2 },
    ],
    ['pageSize=20', { pageSize: 20, page: 1 }],
])('%s is read and written back the same', (search, filters) => {
    expect(parse(search)).toEqual(filters);
    expect(toSearchParams(parse(search)).toString()).toBe(search);
});

test.each([
    'page=0',
    'page=abc',
    'page=1.5',
    'pageSize=15',
    'sortBy=rating',
    'order=desc',
    'minPrice=abc',
    'minPrice=-1',
    'minPrice=1e3',
    'minPrice=10&maxPrice=5',
    'q=+++',
    'category=',
])('%s is ignored', (search) => {
    expect(parse(search)).toEqual({ page: 1 });
});

test.each(['123', 'a+b & c%'])('the search %s survives the URL', (q) => {
    const search = toSearchParams({ q, page: 1 }).toString();
    expect(parse(search).q).toBe(q);
});

test.each([
    ['', '', {}],
    ['5', '', { minPrice: 5 }],
    ['5.', '9.99', { minPrice: 5, maxPrice: 9.99 }],
    ['abc', '', { error: 'Enter prices as numbers, such as 5 or 9.99.' }],
    ['9,99', '', { error: 'Enter prices as numbers, such as 5 or 9.99.' }],
    ['10', '5', { error: "The minimum can't be higher than the maximum." }],
])('prices "%s" to "%s"', (min, max, expected) => {
    expect(parsePriceRange(min, max)).toEqual(expected);
});
```

- [ ] **Step 2: Write the failing hook tests,** with fake timers and a memory router. Each is one test:
    - "typing applies after 300 ms, without a history step": after 299 ms the URL is unchanged, at 300 ms it's `?q=red`, and Back
      leaves the page.
    - "a category chosen while typing applies both": type "red", choose `beauty` at 100 ms. The URL is `?q=red&category=beauty` at
      once, and after 300 ms there's no second change.
    - "a pause after a space keeps the space": type "red ", wait 300 ms. `values.search` is `'red '` and the URL is `?q=red`.
    - "leaving cancels what was typed": type, go to another route at 100 ms, wait 300 ms. The location stays on that route.
    - "Back puts the old values into the fields": choose `beauty`, then `groceries`, go back. `values.category` is `'beauty'`.
    - "a wrong price range keeps the list's prices": from `?maxPrice=5`, type a minimum of 10. After 300 ms `priceError` is the
      message, `filters` is unchanged, and `values.minPrice` is `'10'`. A title typed now still applies.
    - "a new filter, sort order or page size goes back to page 1", from `?page=3`.
    - "Clear filters keeps the sort order and page size", from `?q=a&category=beauty&maxPrice=5&sortBy=price&pageSize=20&page=2`. It
      also clears a wrong price and its message.
    - "correctPage replaces the history entry".
- [ ] **Step 3:** Run `npx vitest run src/features/products/model/filters.test.ts src/features/products/hooks/use-product-filters.test.tsx`.
      Expected: FAIL.
- [ ] **Step 4:** Implement. One function writes the URL, from the typed values and the change together, so a change can't lose
      another. The fields follow the URL only when it changed for another reason than typing. A number with a digit, at most one
      `.` and nothing else is a price.
- [ ] **Step 5:** Run the same command, then `npm run lint` and `npx tsc -b`. Expected: PASS. Comment out the line that cancels the
      timer, see "leaving cancels" fail, and put it back.
- [ ] **Step 6:** Commit: `feat: keep the filters, sorting and page in the URL`

### Task 11: Filter bar

**Files:** modify `src/features/products/components/filter-bar/filter-bar.tsx`, `filter-bar.stories.tsx`,
`model/filter-form.ts` and `src/components/ui/field/field.tsx`. Create `filter-bar.test.tsx`.

**Interfaces:**

- Produces: `FilterBar` props `categoriesFailed?: boolean` and `onRetryCategories?: () => void`, next to the existing ones.

- [ ] **Step 1: Write the failing tests:** "Sort by" offers the five options in the spec's order; a failed category list shows the
      hint as the select's description, and "Try again" calls `onRetryCategories`; when the categories then load, focus is on the
      Category select; a category from the URL that isn't in the list is
      still selected, and shows its slug; with `priceError`, the message describes both price inputs, and the button says
      "Filters (1)" for a category and a wrong price.
- [ ] **Step 2:** Run `npx vitest run src/features/products/components/filter-bar`. Expected: FAIL.
- [ ] **Step 3:** Implement. "Try again" is `<Button variant="link">` under the field. On phones, the "Filters" button is as wide as
      its text and "Sort by" fills the rest of the row. With equal halves, "Price, low to high" is cut off below about 380 px.
      `Field` shows its hint as `small` text, as in Figma. The title field can shrink to 200 px, so everything fits on one row at
      1024 px, where "Clear filters" now drops to a second row alone.
- [ ] **Step 4:** Run again. Expected: PASS. Add the stories `PriceError` and `CategoriesFailed`, and compare all of them with Figma
      at 320, 390, 768 and 1280 px, with the phone panel open and closed.
- [ ] **Step 5:** Commit: `feat: finish the filter bar's states`

### Task 12: Product list

**Files:**

- Create: `src/features/products/components/product-list/product-list.tsx`, its stories and tests,
  `src/features/products/model/count-label.ts` and its test
- Modify: `product-table.tsx`, `product-card.tsx`, their stories and tests

**Interfaces:**

- Consumes: `ProductListResult`, `ProductRow`, `PageSize` (Task 9), `ProductSort` with `'default'` (Task 10), `Table` `updating`
  (Task 7), `Pagination`, `Alert`, `EmptyState`.
- Produces:

```ts
type ProductListProps = {
    list: ProductListResult;
    pageSize: PageSize;
    sort: ProductSort;
    onSortChange: (sort: ProductSort) => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: PageSize) => void;
    onClearFilters: () => void;
    onDelete: (product: ProductRow) => void;
    /** The readable name of a category, or its slug until the names are loaded. */
    categoryName: (slug: string) => string;
    /** The count line, so the page can move focus to it. */
    countRef: RefObject<HTMLParagraphElement | null>;
};
countLabel(page: number, pageSize: number, rowCount: number, total: number): string;
```

- [ ] **Step 1: Write the failing tests.** `countLabel`: "Showing 1–10 of 194 products", "Showing 191–194 of 194 products",
      "Showing 11 of 11 products", "Showing 1 of 1 product", "No products". `ProductList`, one test for each state in Figma:
    - loading shows no page buttons, and the count line is empty for screen readers
    - updating says "Loading products…" in the `status`, with inert rows and working page buttons
    - no match shows its message, and "Clear filters" there calls `onClearFilters` and focuses the count line
    - a load error is an `alert` instead of the table, and "Try again" calls `list.refetch` and focuses the count line
    - a failed refresh shows the warning as a `status`, and Delete still works
    - changing the page calls `scrollIntoView` on the count line and leaves focus on the button (stub `scrollIntoView`)
    - in the default order neither heading is sorted (`aria-sort` is `none` or missing), and pressing Price asks for `price-asc`
    - a row and a card show "Mens Shirts" for `mens-shirts`
- [ ] **Step 2:** Run `npx vitest run src/features/products/components src/features/products/model/count-label.test.ts`. Expected:
      FAIL.
- [ ] **Step 3:** Implement. The count line has `tabIndex={-1}`, `role="status"` and a focus ring, and stays in the page in every
      state. It is only as wide as its text, so the ring doesn't run across the page, and has `scroll-mt-4`, so scrolling to it doesn't cut the ring
      off. While `loading`, it announces "Loading products…" itself, and `Table` stays silent (`announceLoading={false}`).
- [ ] **Step 4:** Run the same command. Expected: PASS. Add one story for each of the 6 states, named as in Figma. Each play
      function checks the exact text. Compare with Figma at 390 and 1280 px.
- [ ] **Step 5:** Commit: `feat: add the product list with all its states`

### Task 13: Delete a product

**Files:**

- Create: `src/features/products/components/delete-product/delete-product.tsx`, its stories and tests
- Modify: `src/features/products/hooks/use-delete-product.ts` and the delete tests in `product-writes.test.tsx`

**Interfaces:**

- Consumes: `finalFocus` (Task 8), `toast`, `usePrefetchProducts`, `ProductRow` (Task 9).
- Produces: `useDeleteProduct` also returns `prefetch: () => void`. `DeleteProduct` has the props below, and its dialog is open
  while `product` isn't `null`.

```ts
type DeleteProductProps = {
    product: ProductRow | null;
    onClose: () => void;
    focusAfterDelete: RefObject<HTMLElement | null>;
};
```

- [ ] **Step 1: Write the failing tests:**
    - opening the dialog loads the full list once, and sends no `DELETE`
    - "Delete" calls `onClose` at once, focuses `focusAfterDelete` and scrolls it into view with `block: 'nearest'`, and shows "Product deleted" with its description only after the
      response
    - Cancel and Escape send nothing, and focus returns to the opener
    - a failed request (`failNext('DELETE', '/auth/products/16', 500)`) shows "Product not deleted" and "Apple was put back. Please
      try again."
    - a created product has its own two texts, and sends no `DELETE`
    - a 401 shows no toast
    - a toast still shows after the component is unmounted before the response
    - a double click on "Delete" sends one request and shows one toast
- [ ] **Step 2:** Run `npx vitest run src/features/products/components/delete-product src/features/products/hooks`. Expected: FAIL.
- [ ] **Step 3:** Implement. Scroll after the dialog has released its scroll lock, because in some browsers it puts the old position
      back when it closes. Check this in a real browser at 390 px. The product's name stays in the dialog while it fades out. `useDeleteProduct` doesn't prefetch on
      mount, because the list page always mounts it.
- [ ] **Step 4:** Run the same command. Expected: PASS. Add stories with a faked `fetch`: `Confirm`, `ConfirmCreated`, `Deleted` and
      `NotDeleted`. Compare them with Figma.
- [ ] **Step 5:** Commit: `feat: delete a product after a confirmation`

### Task 14: The route

**Files:** modify `src/app/routes/products.tsx`. Create `src/app/routes/products.test.tsx`.

**Interfaces:**

- Consumes: `useProductFilters` (Task 10), `useProducts`, `useCategories`, `FilterBar` (Task 11), `ProductList` (Task 12),
  `DeleteProduct` (Task 13), `PageHeader`, `Alert`, `ButtonLink`.

- [ ] **Step 1: Write the failing tests** with `renderApp` and the fake DummyJSON:
    - "the URL restores the view": `/?category=groceries&maxPrice=5&sortBy=price` shows "Showing 1–10 of 17 products", "Lemon"
      first, and the same values in the fields
    - "an edited product that no longer matches leaves the list, also after a refetch": from that URL, record an edit of Lemon with a
      price of 50. Lemon is gone and the count is 16. Refetch by focusing the window after 10 seconds, and check both again
    - "deleting removes the row, updates the count and shows a toast"
    - "a failed delete brings the row back"
    - "deleting the only product on the last page shows the new last page": with 11 products in the fake API, start at `/?page=2`.
      After the delete, the URL is `/` and the count is "Showing 1–10 of 10 products"
    - "page 99 shows the last page and corrects the URL"
    - "Back returns to the previous page of the list"
    - "if the categories fail, the list still works", and "Try again" loads them
    - "the notice, the title and New product are there", with the link to `/products/new`
- [ ] **Step 2:** Run `npx vitest run src/app/routes/products.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement the route in the order of the spec's drawing. It corrects the page only when the rows on screen belong to
      the current view. The categories' names come from `useCategories`.
- [ ] **Step 4:** Run the same command, then `npm test`, `npm run lint`, `npx tsc -b` and `npm run build`. Expected: PASS, and the
      products page has its own chunk.
- [ ] **Step 5:** Commit: `feat: build the products page`

### Task 15: Checks and docs

**Files:** modify `README.md`, `CLAUDE.md`, and any comment that is now wrong. Fixes go where the problem is.

- [ ] **Step 1:** Open the running app with a fake token and a faked API. Screenshot the 12 states at 390 and 1280 px, and the
      default at 768 px, and compare each with its Figma screen. List every difference.
- [ ] **Step 2:** Check 320, 390, 767, 768, 1280 and 1920 px, and a window 400 px high: nothing scrolls sideways, and everything can
      be reached.
- [ ] **Step 3:** Keyboard only: tab order, sorting, paging with repeated Enter, the phone's "Filters" panel, the dialog, and focus
      after each state in the spec.
- [ ] **Step 4:** Run axe on every state. Check the faded rows' contrast by hand if axe skips them.
- [ ] **Step 5:** With a slow API: the first load, a page change, and a second press of "Next" before the first answer. Then refresh,
      Back and Forward on a filtered view, and a page file that fails to load.
- [ ] **Step 6:** `README.md`: the URL parameters, the 300 ms delay, the page sizes, what happens to a wrong price, the stored first
      name, and the toast after a delete. `CLAUDE.md`: the "Products (draft)" page in the Figma list, and the Status paragraph.
- [ ] **Step 7:** Run `npx tsc -b`, `npm run lint`, `npm run format:check`, `npm test` and `npm run build`. Expected: all pass.
- [ ] **Step 8:** Commit: `docs: describe the products page`

**Final review:** one reviewer on the strongest model reads all the code from stages 3 and 4, follows the whole flow in the browser
and decides on every small finding left in the ledger. One pass of fixes, then a check of that pass.

**Stop:** send the user the links to the page, the stories and Figma, the decisions made on the way, and what wasn't checked.
