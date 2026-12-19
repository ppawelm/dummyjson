# Generic Table, and ProductTable built on it: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a config-driven `Table<T>` to `components/ui`, in Figma and then in code, and rebuild `ProductTable` as
a product column config on top of it, deleting `ProductTableRow` and `ProductTableRowSkeleton`.

**Architecture:** First ADR 00014 is drafted, then Figma is updated (`CLAUDE.md`, "Figma comes first for UI
components"). Then comes the code:

- `components/ui/table/table.tsx` exports `Table` and its types. It renders the wrapper, a visually hidden caption, the
  header row and the body, which shows data rows, skeleton rows or the empty slot. It's built from `TableHeaderCell`,
  `TableCell` and `Skeleton`.
- Widths and skeleton shapes are names mapped to classes inside `Table`.
- `ProductTable` keeps its folder. It becomes a column config, plus the conversion between `ProductSort` and the table's
  `{ column, direction }`.

**Tech Stack:** React 19, TypeScript 6 (`NoInfer`), Tailwind 4, `cn` from `@/components/ui/cn/cn`, and Vitest with
Testing Library and user-event (`render` from `@/testing/render`). Also Storybook CSF 4 (`preview.meta`), and the Figma
MCP (`use_figma`, `get_screenshot`).

**Spec:** `docs/superpowers/specs/2026-12-18-generic-table-design.md`

**Commits:** none. The decision-maker reviews and commits. "Check" replaces "Commit".

**Refinements to the spec, decided here:**

1. **Typing.** `Table` is generic over the row type `T` and the column id union `TId`. `sort` and `onSortChange` use
   `NoInfer<TId>`, so `tsc` rejects a `sort.column` that isn't a column id.
2. **The loading status is a live region that is always rendered.** It's a visually hidden `<p role="status">` placed
   before the table, inside the wrapper `div`. It is empty unless `loading`, so screen readers announce the change.
3. **The sort helpers stay private to `product-table.tsx`.** `model/` can't import UI types (ADR 00003), and the
   helpers are tested through clicking the headings.

## Global Constraints

- Figma file `RzpYL4s3ZIFirMr1mCqTjc`. `Table` goes on "Components · Page parts (draft)" (`76:451`), and Product table
  on "Components · Product parts (draft)" (`76:453`). Load the `figma:figma-use` and `figma:figma-generate-library`
  skills before any `use_figma` call. Bind colors, spacing, corners and text styles to the Foundations variables and
  styles. Don't use raw values.
- Names: in code `Table`, `TableColumn`, `TableSort`, `TableColumnWidth`, `TableSkeletonShape`; in Figma `Table` and
  `Product table`.
- Width names → classes: `auto` → none, `fit` → `w-px`, `thumbnail` → `w-16`.
- Skeleton names → `Skeleton` classes: `text` → `w-4/5`, `short-text` → `w-15`, `badge` → `w-20`, `thumbnail` →
  `size-10`, `buttons` → `h-8 w-30`.
- Wrapper `overflow-x-auto rounded-xl border`. `thead` has `border-b`. Every body row has `border-b last:border-b-0`.
- Default `loadingRows` = 5. Features never pass `className` to `Table`, and `Table` has no `className` prop.
- `components/ui` imports nothing from `features/` (ADR 00003). No new dependency.
- Each component gets its own folder, with no `index.ts` (ADR 00002). The `Table` stories use neutral data (people:
  name, role, age), not products.
- `npm test`, `npx tsc -b`, `npm run lint`, `npx prettier --check . '!.superpowers/**'` and `npm run build` pass at the
  end of every code task.

## Review Focus

1. **A refetch with rows already on screen and `loading` on:** only skeleton rows show, never stale rows next to
   skeletons. Tested in Task 3 (`loading hides the data rows`).
2. **No rows and no `empty` slot:** the body renders no rows and doesn't crash, so there's no stray empty row. Tested
   in Task 3.
3. **No `sort` given:** every sortable heading shows `aria-sort="none"`, and clicking one asks for ascending. Clicking
   a different heading while one is sorted also asks for that column ascending. Tested in Task 3.
4. **Keyboard:** a sort heading is reached with Tab and triggered with Enter. Tested in Task 3. The focus ring isn't
   clipped by the wrapper's `overflow-x-auto`, checked by eye in Task 5.
5. **A narrow desktop window or a very long title:** the table scrolls sideways inside its rounded border, and the
   actions column doesn't wrap its buttons. Checked in Task 5 at 768 px with a long-title row in the `ProductTable`
   story.

---

### Task 1: ADR 00014, how tables are built

**Files:**

- Create: `.ADL/00014-config-driven-table.md`
- Modify: `.ADL/README.md` (the Records table)

**Interfaces:**

- Produces: the ADR, status `proposed`, linked from the spec's goal 1.

- [ ] **Step 1: Draft the record with the `/adr` skill** (`.claude/skills/adr/SKILL.md`). It covers these options, as
      in the spec's Approaches:
    - **A. A hand-written `Table<T>` with a column config.**
    - **B. TanStack Table underneath.**
    - **C. shadcn-style building blocks.**

    The recommendation is A. The decision-maker has already chosen A (2026-12-18), so record that in the Recommendation
    section, but keep `status: proposed`. Note the link to ADR 00009's open question 5 ("no `className` from features"):
    widths and skeleton shapes are names, so the table works whichever way that question is decided.

- [ ] **Step 2: Check:** `npx prettier --check .ADL`. The README's Records table has the 00014 row with the status
      `proposed`. Show the record to the decision-maker. **Don't wait for acceptance before going on** (spec, "Calls
      made by Claude").

### Task 2: `Table` and Product table in Figma

**Files:**

- Figma: pages `76:451` and `76:453`
- Modify: `CLAUDE.md` (the Page parts and Product parts lines of the Figma page list)

**Interfaces:**

- Produces: the node IDs of the `Table` component set and the rebuilt `Product table`, which Task 5 compares against.
  Write them in this plan's checkbox notes when done.

- [ ] **Step 1: Read the current state.** Get the metadata of `76:451` and `76:453`, and find Table header cell, Table
      cell, Product table (if it exists), Product table row, and any row skeleton. Screenshot Product table row and
      Product table (or the row, if there's no table) as the reference. Read their fills, border, corner and padding
      variables to reuse.
- [ ] **Step 2: Create `Table`** on `76:451`, a component set with `State` = Default / Loading / Empty:
    - A frame with the border and `rounded-xl` corner, vertical layout.
    - A header row of `Table header cell` instances with a bottom border.
    - Default: three rows of `Table cell` instances, with neutral content (Name, Role, Age; Name sortable).
    - Loading: three rows whose cells hold `Skeleton` instances in the `text`, `short-text` and `badge` shapes.
    - Empty: the header row, then one full-width row holding an `Empty state` instance.
- [ ] **Step 3: Lay out "Block / Table"** like the other blocks: a heading "Table", the three variants with labels, and
      this description: "A list of rows described by a column config. Each column has a header, a cell, and optional
      sortable, hidden header, width (auto, fit, thumbnail) and skeleton shape (text, short text, badge, thumbnail,
      buttons). The table never sorts or paginates the rows itself."
- [ ] **Step 4: Rebuild `Product table`** on `76:453` as `Table` instances, Default and Loading, with the five product
      columns: an image column with a hidden heading, Title (sortable), Category, Price (sortable), and Actions. Use
      the same cell content as the step 1 reference: a thumbnail; the title link with a New or Edited badge; a category
      badge; the price; Edit and Delete compact outline buttons. If Product table already exists, rebuild it in place
      to keep its node ID.
- [ ] **Step 5: Remove "Product table row"**, and its skeleton if one exists. First check that no other node uses an
      instance of it (`get_metadata` search). If anything does, replace that use with `Product table` before removing.
- [ ] **Step 6: Check:** screenshot "Block / Table" and Product table. Product table matches the step 1 reference row
      for row, except for the changes this spec allows (shared wrapper and borders).
- [ ] **Step 7: Update `CLAUDE.md`'s page list:**
    - Page parts: "app header, page header, table, table header cell, table cell, pagination", with "table" linked to
      the new block's node.
    - Product parts: "filter bar, product status badge, product table, product card, image gallery, details row".
- [ ] **Step 8: Check:** show the decision-maker the step 6 screenshots, and wait for an OK before Task 3.

### Task 3: `Table` in code

**Files:**

- Create: `src/components/ui/table/table.tsx`
- Create: `src/components/ui/table/table.test.tsx`
- Create: `src/components/ui/table/table.stories.tsx`

**Interfaces:**

- Consumes: `TableHeaderCell` (`children: string`, `sort?: 'none' | 'ascending' | 'descending'`, `onSort?`,
  `className?`), `TableCell` (`td` props), and `Skeleton` (`div` props).
- Produces, all exported from `@/components/ui/table/table`:

```ts
type TableColumnWidth = 'auto' | 'fit' | 'thumbnail';
type TableSkeletonShape =
    'text' | 'short-text' | 'badge' | 'thumbnail' | 'buttons';
type TableSort<TId extends string = string> = {
    column: TId;
    direction: 'ascending' | 'descending';
};
type TableColumn<T, TId extends string = string> = {
    id: TId;
    header: string;
    cell: (row: T) => ReactNode;
    sortable?: boolean;
    hideHeader?: boolean;
    width?: TableColumnWidth; // default 'auto'
    skeleton?: TableSkeletonShape; // default 'text'
};
type TableProps<T, TId extends string> = {
    caption: string;
    columns: readonly TableColumn<T, TId>[];
    rows: readonly T[];
    getRowKey: (row: T) => Key;
    loading?: boolean;
    loadingRows?: number; // default 5
    empty?: ReactNode;
    sort?: TableSort<NoInfer<TId>>;
    onSortChange?: (sort: TableSort<NoInfer<TId>>) => void;
};
function Table<T, TId extends string>(props: TableProps<T, TId>): JSX.Element;
```

- [ ] **Step 1: Write the failing tests** in `table.test.tsx`. The fixture is
      `people = [{ id: 1, name: 'Ada', role: 'Engineer', age: 36 }, { id: 2, name: 'Linus', role: 'Maintainer', age: 54 }]`.
      The columns are `name` (sortable), `role`, `age` (sortable), and `avatar` (`hideHeader`, `header: 'Avatar'`,
      `width: 'thumbnail'`). Use `caption="People"`, `getRowKey={(p) => p.id}`, and `render` from `@/testing/render`.
    - `renders a heading per column and a cell per column per row, in order`: the `columnheader` names are
      `['Avatar', 'Name', 'Role', 'Age']` in the columns' order. `getAllByRole('row')` has length 3. The second row's
      cells read `['', 'Ada', 'Engineer', '36']`.
    - `is named by its caption`: `getByRole('table', { name: 'People' })`.
    - `a hidden heading is announced but not shown`: `getByRole('columnheader', { name: 'Avatar' })` contains an
      element with the class `sr-only`.
    - `a column that isn't sortable has no button`: `within(getByRole('columnheader', { name: 'Role' }))` →
      `queryByRole('button')` is null.
    - `with no sort, sortable headings are unsorted, and clicking one asks for ascending`: the Name heading has
      `aria-sort="none"`. Clicking the "Name" button → `onSortChange` called with
      `{ column: 'name', direction: 'ascending' }`.
    - `clicking the sorted heading flips it`: with `sort={{ column: 'name', direction: 'ascending' }}`, Name has
      `aria-sort="ascending"` and Age has `aria-sort="none"`. Click Name → `{ column: 'name', direction: 'descending' }`.
      With `descending`, click Name → `ascending`.
    - `clicking another heading asks for that column ascending`: sorted by name descending, click Age →
      `{ column: 'age', direction: 'ascending' }`.
    - `a sort heading works with the keyboard`: `user.tab()` until the "Name" button has focus, then
      `user.keyboard('{Enter}')` → `onSortChange` called once.
    - `loading hides the data rows and shows skeleton rows`: with `loading` and `people` as rows, `queryByText('Ada')`
      is null. `getAllByRole('row', { hidden: true })` has length 1 + 5. With `loadingRows={2}`, it has length 1 + 2.
      The table has `aria-busy="true"`.
    - `loading is announced`: `getByRole('status')` has text matching `/loading people/i` while loading, and is empty
      when not.
    - `empty shows when there are no rows and the table isn't loading`: `rows={[]}` and `empty={<p>No people</p>}` →
      `getByText('No people')`, inside a cell with `colSpan` 4. The headings are still there. With `loading` too,
      `queryByText('No people')` is null.
    - `no rows and no empty slot renders no body rows`: `getAllByRole('row')` has length 1.
    - Type checks: in the same file, add `// @ts-expect-error` lines for `sort={{ column: 'nope', direction: 'ascending' }}`
      and for `width: 'w-16'` in a column. This makes `tsc -b` fail if the typing loosens.
- [ ] **Step 2: Run the tests to check they fail.** Run: `npx vitest run src/components/ui/table`. Expected: FAIL, the
      module can't be resolved.
- [ ] **Step 3: Implement `Table` in `table.tsx`.**
    - Lookup objects `widths: Record<TableColumnWidth, string>` and `skeletons: Record<TableSkeletonShape, string>`
      hold the classes from Global Constraints, written in full so Tailwind finds them.
    - A sortable heading gets `sort={sort?.column === id ? sort.direction : 'none'}`. Its `onSort` asks for
      `descending` only when the column is sorted `ascending`, and asks for `ascending` otherwise.
    - A hidden heading is `<th scope="col"><span className="sr-only">{header}</span></th>`, as in today's
      `ProductTable`.
    - Skeleton rows are `<tr aria-hidden>`, keyed by index, and each cell holds `<Skeleton className={skeletons[shape]} />`.
    - The empty row is `<tr><TableCell colSpan={columns.length}>{empty}</TableCell></tr>`, rendered only when
      `!loading && rows.length === 0 && empty`.
    - A doc comment says what the table does and doesn't do: "Renders rows from a column config. It never sorts,
      filters or paginates. It reports the heading the user clicked through `onSortChange`."
- [ ] **Step 4: Run the tests to check they pass.** Run: `npx vitest run src/components/ui/table`. Expected: PASS.
- [ ] **Step 5: Write the stories** in `table.stories.tsx` (desktop viewport global, like `product-table.stories.tsx`),
      with the people fixture and a `useState` render for sorting: `Default` (no sort), `Sorted` (name ascending),
      `Loading`, and `Empty` (an `EmptyState` with `icon={UserIcon}`, the title "No people", and a one-line
      description).
- [ ] **Step 6: Check:** the five commands in Global Constraints pass.

### Task 4: `ProductTable` on `Table`

**Files:**

- Modify: `src/features/products/components/product-table/product-table.tsx`
- Modify: `src/features/products/components/product-table/product-table.stories.tsx`
- Create: `src/features/products/components/product-table/product-table.test.tsx`
- Delete: `src/features/products/components/product-table-row/` (component, stories, test)
- Delete: `src/features/products/components/product-table-row-skeleton/` (component, stories)

**Interfaces:**

- Consumes: `Table`, `TableColumn`, `TableSort` from Task 3.
- Produces:

```ts
type ProductTableItem = { product: Product; status?: ProductStatus };
type ProductTableProps = {
    items: readonly ProductTableItem[];
    loading?: boolean;
    empty?: ReactNode;
    sort: ProductSort;
    onSortChange: (sort: ProductSort) => void;
    onDelete: (product: Product) => void;
};
function ProductTable(props: ProductTableProps): JSX.Element;
```

- [ ] **Step 1: Write the failing tests** in `product-table.test.tsx`. Move the three tests from
      `product-table-row.test.tsx`, adapted to `<ProductTable items={[{ product: apple }]} … />`. Then add:
    - `Delete calls onDelete with the product`: click "Delete Apple" → `onDelete` called with `apple`.
    - `the headings sort by title and price`: with `sort="price-asc"`, Price has `aria-sort="ascending"`. Click Price
      → `onSortChange('price-desc')`. Click Title → `onSortChange('title-asc')`.
    - `Category and the image column can't be sorted`: no button in either heading. The image heading is named "Image".
    - `loading shows no products`: with `loading`, `queryByText('Apple')` is null.
- [ ] **Step 2: Run the tests to check they fail.** Run:
      `npx vitest run src/features/products/components/product-table`. Expected: FAIL, because `ProductTable` doesn't
      take `items` yet.
- [ ] **Step 3: Rewrite `ProductTable`.**
    - `const columns: TableColumn<ProductTableItem, ProductColumnId>[]`, where
      `ProductColumnId = 'image' | 'title' | 'category' | 'price' | 'actions'`. `onDelete` reaches the actions cell
      through a closure, so the columns come from a module-level factory `productColumns(onDelete)`, called inside
      `ProductTable`.
    - The cells' JSX comes from today's `ProductTableRow`, unchanged: the thumbnail, the title `TextLink` with
      `ProductStatusBadge`, the category `Badge`, `formatPrice`, and the Edit `ButtonLink` and Delete `Button`.
    - Skeletons: image → `thumbnail`, title → `text`, category → `badge`, price → `short-text`, actions → `buttons`.
      Widths: image → `thumbnail`, actions → `fit`.
    - Private helpers: `toTableSort(sort: ProductSort): TableSort<'title' | 'price'>`, and
      `fromTableSort(sort: TableSort<'title' | 'price'>): ProductSort`. They map `'price-asc'` ⇄
      `{ column: 'price', direction: 'ascending' }`. `onSortChange` from `Table` can only name a sortable column; if
      its type allows any `ProductColumnId`, ignore ids other than `title` and `price`.
    - `caption="Products"`, `getRowKey={(item) => item.product.id}`.
- [ ] **Step 4: Run the tests to check they pass.** Run:
      `npx vitest run src/features/products/components/product-table`. Expected: PASS.
- [ ] **Step 5: Delete the row and row-skeleton folders.** Then run `grep -rn "ProductTableRow" src` and expect no
      output.
- [ ] **Step 6: Update the stories** in `product-table.stories.tsx`:
    - `WithProducts`: today's three products (Lemon; Banana Bread `new`; Apple `edited`) plus one with a very long
      title (Review Focus 5).
    - `Loading`
    - `Empty`: an `EmptyState` with `icon={NoResultsIcon}` and the title "No products match your filters".

    Keep the `useState` sort render.

- [ ] **Step 7: Check:** the five commands in Global Constraints pass.

### Task 5: Compare with Figma, and check accessibility

**Files:** none changed, unless a difference is found.

- [ ] **Step 1: Screenshot the stories** in Storybook (`npm run storybook`) at 1280 px: the four `Table` stories and
      the three `ProductTable` stories. Also screenshot `ProductTable` WithProducts at 768 px.
- [ ] **Step 2: Compare** the screenshots with the Task 2 Figma nodes. Check the border, corners, row borders, cell
      padding (16 px at the row's ends, 8 px between), the heading text style and sort icons, the skeleton sizes, and
      the empty row. Fix whichever side is wrong, and compare again.
- [ ] **Step 3: Check the keyboard by eye:** Tab through `ProductTable` WithProducts. The sort buttons show a full
      focus ring, not clipped by the wrapper (Review Focus 4). At 768 px, the table scrolls sideways and the Edit and
      Delete buttons stay on one line (Review Focus 5).
- [ ] **Step 4: Run axe** on all seven stories. Expected: no violations.
- [ ] **Step 5: Check:** the five commands in Global Constraints pass. Report to the decision-maker with the
      screenshots, and remind them that ADR 00014 is waiting for their acceptance.
