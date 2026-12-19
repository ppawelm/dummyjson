# Table on phones: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Below `md` (768 px), `Table` renders a list of cards: a caller's `mobileItemRenderer`, or a default card
built from each column's `mobile` role. `ProductTable` passes `ProductCard` and `ProductCardSkeleton`.

**Architecture:** ADR 00014 is updated first, then Figma (`CLAUDE.md`, "Figma comes first"). In code:

- `components/ui/table/use-media-query.ts` is a `useSyncExternalStore` hook over `window.matchMedia`. `Table` asks it
  for `(min-width: 48rem)` and renders **only** the table or the list.
- `components/ui/table/table-mobile.tsx` is private to the folder. It holds the phone list, the default card and the
  default skeleton card. `table.tsx` keeps the desktop markup and picks between the two.
- Tests get a `matchMedia` stub that reports desktop by default, and a `setViewport` helper.

**Tech Stack:** React 19 (`useSyncExternalStore`), TypeScript 6, Tailwind 4, `Card`, `Text` and `Skeleton` from
`components/ui`, Vitest with Testing Library (`render` from `@/testing/render`), Storybook CSF 4, the Figma MCP.

**Spec:** `docs/superpowers/specs/2026-12-18-table-phone-layout-design.md`

**Commits:** none. The decision-maker reviews and commits. "Check" replaces "Commit".

**Refinements to the spec, decided here:**

1. **Empty details are left out.** A `detail` whose `cell` returns `null`, `undefined`, `false` or `''` renders no line
   in the default card. Otherwise a column like the tests' `avatar` (cell `() => null`) would leave a bare header.
2. **The default card's title is a `<p>`, not a heading.** `Table` can't know the page's heading levels. A caller who
   wants headings passes a renderer, as `ProductCard` does with its `<h2>`.
3. **The default card mirrors `ProductCard`'s layout,** so the two phone looks agree:
    - `Card` is `flex flex-col gap-4`.
    - The top row is `flex gap-4`: the media area (`shrink-0`), then a `flex min-w-0 flex-col gap-1` column holding the
      title (`Text variant="section-title"`, `wrap-break-word`) and the detail lines.
    - The actions row is `flex gap-2 *:flex-1`.
    - A detail line is `<p className="flex gap-2">`, the header in `Text tag="span" variant="small"` with
      `text-muted-foreground`, then the value.
    - The card is left out of a row that has nothing in it.

## Global Constraints

- Figma file `RzpYL4s3ZIFirMr1mCqTjc`. Load `figma:figma-use` and `figma:figma-generate-library` before any
  `use_figma` call. Bind colors, spacing, corners and text styles to Foundations variables and styles.
- The breakpoint is `(min-width: 48rem)`, which is Tailwind's `md`. From `md` up, today's table markup and classes stay
  exactly as they are.
- Names: `TableMobileRole = 'media' | 'title' | 'detail' | 'actions' | 'hidden'`, the column prop `mobile` (default
  `'detail'`), and the table props `mobileItemRenderer?: (row: T) => ReactNode` and `mobileItemSkeleton?: ReactNode`.
  `TableMobileRole` is exported from `table.tsx`.
- Phone markup:
    - The same visually hidden `<p role="status">`.
    - `<ul aria-label={caption} className="flex flex-col gap-3">`, with `aria-busy` while loading, holding one `<li>` per
      row (keyed by `getRowKey`) or `loadingRows` `<li aria-hidden>`.
    - When the list is empty and not loading: `empty` in a `<div className="rounded-xl border">`, with no `<ul>`.
- Only one tree is in the DOM at a time. `components/ui` imports only `components` (ADR 00003). No new dependency.
- `ProductCard` and `ProductCardSkeleton` don't change.
- At the end of every code task, these pass: `npm test`, `npx tsc -b`, `npm run lint`, `npm run format:check` and
  `npm run build`.

## Review Focus

1. **Resizing across `md` with rows on screen,** for example rotating a tablet: the layout switches without a reload.
   Tested in Task 4 (`switches layout when the viewport changes`).
2. **Refetching on a phone with rows already shown:** only skeleton cards show, never stale cards next to skeletons.
   Tested in Task 4 (`phone loading hides the cards`).
3. **A column whose cell renders nothing on a phone:** no bare header line. Tested in Task 4
   (`phone card leaves out empty details`).
4. **A long unbroken product title at 320 px:** it wraps, with no sideways scroll, and Edit and Delete stay visible.
   Checked in Task 6 with the `WithProducts` story's long eggs title.
5. **Exactly 767 px and 768 px:** cards at 767 px, the table at 768 px. Checked in Task 6 in a real browser, because
   the stub can't measure CSS pixels.

---

### Task 1: Update ADR 00014

**Files:** Modify `.ADL/00014-config-driven-table.md`, and its row in `.ADL/README.md` only if the title changes.

- [ ] **Step 1:** Follow the `/adr` skill's rules. The record stays `proposed`. Edit the place that says the phone
      layout stays a list of `ProductCard`s and the config doesn't drive cards (around line 43). It now says:
    - Below `md`, `Table` renders cards.
    - `mobileItemRenderer` and `mobileItemSkeleton` override them.
    - Column `mobile` roles build a default card.
    - `ProductTable` passes `ProductCard`.

    Link the spec under More Information. Add the "only one tree, through `matchMedia`" choice and its test-stub cost
    under Consequences.

- [ ] **Step 2: Check.** Every link in the record resolves, and `npm run format:check` passes.

### Task 2: Phone variants in Figma

**Interfaces:** Produces the Figma nodes Task 6 compares against. Record their ids in the ledger.

- [ ] **Step 1:** Read the **Table** set (`122:205`: Default `122:37`, Loading `122:98`, Empty `122:168`) and the
      **Product table** set (`123:1031`: `123:395`, `123:718`, `123:952`). Find the `Card`, `Product card`,
      `Product card skeleton`, `Skeleton` and `Empty state` components by name.
- [ ] **Step 2: Table.**
    - Add a `Viewport` variant property. The three existing variants become `Viewport=Desktop`.
    - Add `State=Default/Loading/Empty, Viewport=Phone` at 320 px wide, laid out as in Global Constraints and
      Refinement 3, with the people sample: Ada Lovelace / Engineer / 36, Linus Torvalds / Maintainer / 54, Grace Hopper /
      Admiral / 85. The name is the `title`; Role and Age are `detail` lines with muted `small` headers.
    - Loading shows three skeleton cards: a `w-4/5` title, a `w-20` badge and `w-15` short text.
    - Empty is the bordered box holding `Empty state` ("No people match").
    - The cards are `Card` instances, with no new component. Lay out the six variants in a grid.
- [ ] **Step 3: Product table.** Same `Viewport` property. The phone variants hold `Product card` instances (Lemon;
      Banana Bread with the New badge; Apple, Edited; the long eggs title), three `Product card skeleton` instances, and the
      Empty box ("No products match").
- [ ] **Step 4:** Update both set descriptions to mention the `mobile` roles, `mobileItemRenderer` and
      `mobileItemSkeleton`.
- [ ] **Step 5: Check.** Screenshot both sets. No clipped text, variants don't overlap, and phone frames are 320 px
      wide.

### Task 3: `useMediaQuery`, and a `matchMedia` stub for tests

**Files:**

- Create: `src/components/ui/table/use-media-query.ts`, `src/components/ui/table/use-media-query.test.tsx`,
  `src/testing/viewport.ts`
- Modify: `src/testing/setup.ts`

**Interfaces:**

- Produces: `useMediaQuery(query: string): boolean` (a named export), and `setViewport(viewport: 'phone' | 'desktop'):
void` from `@/testing/viewport`.
    - The stub answers `matches: true` for any query starting `(min-width` only while the viewport is `'desktop'`, and
      `false` for every other query.
    - `setViewport` updates the answer and calls every registered `change` listener inside React's `act`.
    - `setup.ts` installs the stub on `window.matchMedia` once, and resets the viewport to `'desktop'` in `afterEach`.

- [ ] **Step 1: Write the failing tests** in `use-media-query.test.tsx`, using a probe component that renders
      `useMediaQuery('(min-width: 48rem)') ? 'wide' : 'narrow'`:

```tsx
test('matches the desktop viewport by default', () => {
    render(<Probe />);
    expect(screen.getByText('wide')).toBeInTheDocument();
});

test('re-renders when the viewport changes', () => {
    render(<Probe />);
    setViewport('phone');
    expect(screen.getByText('narrow')).toBeInTheDocument();
    setViewport('desktop');
    expect(screen.getByText('wide')).toBeInTheDocument();
});

test('only min-width queries follow the viewport', () => {
    setViewport('phone');
    expect(window.matchMedia('(min-width: 48rem)').matches).toBe(false);
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(
        false,
    );
});

// Runs after the test above left the viewport on phone: the afterEach reset must have put it back.
test('a phone viewport from an earlier test does not leak', () => {
    expect(window.matchMedia('(min-width: 48rem)').matches).toBe(true);
});
```

- [ ] **Step 2: Run it.** `npx vitest run src/components/ui/table/use-media-query.test.tsx` fails, because the module
      and helper don't exist.
- [ ] **Step 3:** Implement the hook with `useSyncExternalStore`: subscribe adds and removes a `change` listener on
      `window.matchMedia(query)`, and the snapshot is `.matches`. Then write the stub and helper, and wire `setup.ts`.
- [ ] **Step 4: Run it.** The file passes, and `npm test` still passes all 125 existing tests.
- [ ] **Step 5: Check.** Run the Global Constraints commands.

### Task 4: `Table` on phones

**Files:**

- Create: `src/components/ui/table/table-mobile.tsx`
- Modify: `src/components/ui/table/table.tsx`, `table.test.tsx`, `table.stories.tsx`

**Interfaces:**

- Consumes: `useMediaQuery` and `setViewport` (Task 3).
- Produces:
    - `TableMobileRole`, `TableColumn.mobile`, and `TableProps.mobileItemRenderer` / `mobileItemSkeleton`, all named as
      in Global Constraints.
    - `table-mobile.tsx` exports `TableMobileList<T, TId>`. Its props are `caption`, `columns`, `rows`, `getRowKey`,
      `loading`, `loadingRows`, `empty`, `mobileItemRenderer` and `mobileItemSkeleton`, each with the same type as on
      `TableProps`.
    - `table.tsx` renders `TableMobileList` when `useMediaQuery('(min-width: 48rem)')` is false.

- [ ] **Step 1: Write the failing tests** in `table.test.tsx`. Each one calls `setViewport('phone')` before `render`.
      Phone columns map the existing `columns` to `avatar` → `media` (its cell becomes `<img alt="avatar" src="a.png" />`, so it has the `img` role),
      `name` → `title`, and role and age left at the default. They add an `actions` column whose cell is a fragment of two
      buttons, `Edit {name}` and `Delete {name}`.
    - `phone renders a list of cards, not a table`: `getByRole('list', { name: 'People' })`; 2 `listitem`s;
      `queryByRole('table')` is null.
    - `phone card shows the title, details with their headers, media and actions`: within the first item: 'Ada',
      'Role', 'Engineer', 'Age', '36', `getByRole('img', { name: 'avatar' })`, and buttons 'Edit Ada' and 'Delete Ada'.
    - `phone card leaves out hidden columns`: with age set to `mobile: 'hidden'`, the first item has no 'Age' and no '36'.
    - `phone card leaves out empty details`: with the original `avatar` column (cell `() => null`, no `mobile` role),
      the item's text doesn't contain 'Avatar'.
    - `phone card shows only the value for a hidden-header detail`: role set to `hideHeader: true` gives 'Engineer' and
      no 'Role'.
    - `mobileItemRenderer replaces the default card`: a `vi.fn((p) => <span>card {p.name}</span>)` is called twice, and
      'card Ada' is shown with no 'Role'.
    - `phone loading hides the cards`: `loading` with rows. 5 hidden `listitem`s (`{ hidden: true }`), no 'Ada', the list
      has `aria-busy="true"`, and the status says 'Loading people'. With `loadingRows={3}` and
      `mobileItemSkeleton={<span>sk</span>}`: 3 'sk'.
    - `phone empty shows the empty slot with no list`: `rows={[]}`, `empty={<p>Nobody</p>}` gives 'Nobody', and
      `queryByRole('list')` is null.
    - `switches layout when the viewport changes`: render on phone, then `setViewport('desktop')` gives a `table`, then
      `setViewport('phone')` gives a `list`.
- [ ] **Step 2: Run it.** `npx vitest run src/components/ui/table/table.test.tsx`. The new tests fail and the 12
      existing ones pass.
- [ ] **Step 3:** Add the types and props to `table.tsx`, give `mobile` a JSDoc that says it defaults to `detail`, and
      give the renderer a JSDoc that says the page provides any sort control. Build `table-mobile.tsx` from Global
      Constraints and Refinements 1–3. The default skeleton card puts each column's `skeleton` shape in its role's area.
- [ ] **Step 4: Run it.** The file passes, and so does `npm test`.
- [ ] **Step 5: Stories.** Give the people columns `name` → `mobile: 'title'`, and add
      `CustomMobileItem`, which passes a small renderer and skeleton. Don't set viewport globals (the picker stays free).
      Storybook's default 320 px shows cards. Its docs line says to pick a desktop viewport to see the table.
- [ ] **Step 6: Check.** Run the Global Constraints commands.

### Task 5: `ProductTable` passes `ProductCard`

**Files:** Modify `src/features/products/components/product-table/product-table.tsx` and `product-table.test.tsx`.

**Interfaces:** Consumes the Task 4 props.

- [ ] **Step 1: Write the failing tests.** Each calls `setViewport('phone')` first and uses `renderTable`.
    - `phone shows each product as a card`: `getByRole('article')`, and `getByRole('heading', { level: 2, name:
'Apple' })`. The 'Edit Apple' link points to `/products/1/edit`.
    - `phone Delete calls onDelete with the product`: clicking 'Delete Apple' calls `onDelete` with `apple`.
    - `phone loading shows card skeletons`: `loading` gives 5 hidden `listitem`s and no 'Apple'.
- [ ] **Step 2: Run it.** `npx vitest run src/features/products/components/product-table`. The new tests fail, because
      the default card has no article or heading.
- [ ] **Step 3:** Pass `mobileItemRenderer={({ product, status }) => <ProductCard product={product} status={status}
onDelete={onDelete} />}` and `mobileItemSkeleton={<ProductCardSkeleton />}`.
- [ ] **Step 4: Run it.** The folder passes, and so does `npm test`.
- [ ] **Step 5: Check.** Run the Global Constraints commands.

### Task 6: Compare with Figma, and check phones in a browser

- [ ] **Step 1:** Use the running Storybook on 6006 (start one only if none is running), with Playwright `channel:
'msedge'`. Screenshot every `Table` and `ProductTable` story at 320 px and 1280 px, and compare each with its Figma
      variant from Task 2. Fix whichever side is wrong, and screenshot again.
- [ ] **Step 2:** At 320, 375, 400 and 767 px, `document.documentElement.scrollWidth <= clientWidth`, the long eggs
      title wraps, and Edit and Delete are inside the viewport. At 767 px there's a `list`; at 768 px there's a `table`.
- [ ] **Step 3:** axe on each story at 320 px and 1280 px finds 0 violations. Tab order inside a product card is:
      title link, Edit, Delete.
- [ ] **Step 4:** In Storybook, switching the device picker from a phone to a desktop viewport changes the layout
      without a reload.
- [ ] **Step 5: Check.** Run the Global Constraints commands one last time.
