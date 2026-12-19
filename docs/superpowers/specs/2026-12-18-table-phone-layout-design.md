# Table on phones: design

Full design. The decision-maker (pawel) asked on 2026-12-18 to fix how tables behave on phones, chose "the table
stacks rows into cards" over the other ideas, asked to keep `ProductCard` and let the table take a
`mobileItemRenderer` prop, and chose "column roles as the fallback" when no renderer is given.

## Intent

The generic `Table` (`src/components/ui/table/table.tsx`, see `2026-12-18-generic-table-design.md` and ADR 00014)
puts the whole `<table>` in an `overflow-x-auto` box. On a phone (Storybook's default viewport is 320 px) the products
table scrolls sideways: at 400 px it is already 475 px wide, and Edit and Delete sit off-screen. The brief asks for
"a responsive table or cards" that works on mobile and desktop.

The app is meant to grow **lists of other things** (users, carts, posts). So the phone layout should come from the
table itself: a list with a tailored card passes its own card, and any other list still gets readable phone cards from
its column config, with no new component.

Following `CLAUDE.md`, Figma is updated first and the code is built to match it one to one.

## Goals

1. **Below `md` (768 px), `Table` renders a list of cards, not a table.** From `md` up it renders today's table,
   unchanged.
2. **`mobileItemRenderer?: (row: T) => ReactNode`**: when given, each card is what it returns.
   **`mobileItemSkeleton?: ReactNode`**: when given, it is what each loading card shows.
3. **Column roles as the fallback.** Each column may set `mobile?: TableMobileRole`, one of `media`, `title`,
   `detail`, `actions`, `hidden`. Without a renderer, `Table` builds each card from the columns' `cell` output, placed by
   role. Without a skeleton, it builds each loading card from the columns' roles and `skeleton` shapes.
4. **`ProductTable` passes `ProductCard` and `ProductCardSkeleton`**, which stay as they are (code, stories, tests and
   Figma).
5. **Figma** gets phone variants for `Table` and `Product table` before the code changes.
6. **ADR 00014** (still `proposed`) is updated: its "phone layout stays a list of `ProductCard`s, the config doesn't
   drive cards" note becomes this design.

## Non-goals

- Sorting on phones inside `Table`. On phones there are no headings, so `Table` offers no sort control there. The page
  provides one; for products, `FilterBar` already has a "Sort by" select on phones. The prop docs say so.
- Changing `ProductCard` or `ProductCardSkeleton`.
- Setting `mobile` roles on the product columns. `ProductTable` passes a renderer, so roles would never be used there.
  The fallback is shown with the people sample in the `Table` stories.
- A tablet-specific layout, configurable breakpoints, or a per-table breakpoint. `md` is the only switch, the same one
  `FilterBar` uses.
- Sticky headers, pinned columns, or scroll shadows for the desktop table.

## Anti-goals

- Any phone width where Edit, Delete or other actions are off-screen or need a sideways scroll.
- Two copies of the list in the DOM at once (a hidden table plus a hidden list). Tests in jsdom see both, because jsdom
  applies no Tailwind CSS, and every link and button would be duplicated for them.
- Breaking the 125 existing tests, or changing the desktop table's look.

## Approaches considered

1. **Better sideways scroll** (pinned first column, edge fade): cheapest, but phones still get a wide table. Not chosen.
2. **Hide columns on phones** (`hideBelow: 'md'`): one table, but data is hidden or squeezed. Not chosen.
3. **Swap to `ProductCard` below `md`** in the page: matches the earlier design, but every new list needs its own card.
   Not chosen on its own; it survives as the renderer.
4. **The table stacks rows into cards**, from column roles, plus a renderer that overrides them. **Chosen** (the
   decision-maker picked 4, then asked for the renderer, then for roles as the fallback).

## Design

### Switching layouts

_Claude's call:_ `Table` reads `window.matchMedia('(min-width: 48rem)')` through a small `useMediaQuery(query)` hook
built on `useSyncExternalStore`, and renders **only one** tree: the table from `md` up, the list below it. Why: it
meets the "one copy in the DOM" anti-goal, and Storybook's device picker switches the layout live as the frame
resizes. Cost: tests need a `matchMedia` stub. The app is a client-only SPA, so the first render already has the right
answer and there is no flash.

- The hook lives next to `Table`, in `src/components/ui/table/use-media-query.ts`, because the boundaries rules let
  `components` import only `components`. It moves when a second component needs it.
- `src/testing/setup.ts` installs a `matchMedia` stub that reports **desktop** by default, so existing tests keep
  passing. A helper in `src/testing/` (e.g. `setViewport('phone' | 'desktop')`) changes the answer and notifies
  listeners, for the phone tests.

### Phone markup

- The same visually hidden `<p role="status">` as today ("Loading {caption}").
- With rows: `<ul aria-label={caption} className="flex flex-col gap-3">`, one `<li>` per row, keyed by `getRowKey`.
  Each `<li>` holds `mobileItemRenderer(row)` if given, else the default card.
- Loading: `aria-busy` on the `<ul>`, and `loadingRows` `<li aria-hidden>` items, each holding `mobileItemSkeleton` if
  given, else the default skeleton card.
- Empty (no rows, not loading): `empty` inside the same bordered, rounded box the table uses (`rounded-xl border`), with
  no list around it.

### The default card (no renderer)

A `Card` laid out by role. Columns with the same role keep their config order.

```
┌──────────────────────────────┐
│ ┌─────┐ Ada Lovelace         │  title
│ │media│ Role  Mathematician  │  detail (header + value)
│ └─────┘ Age   36             │  detail
│ [   action   ] [  action   ] │  actions
└──────────────────────────────┘
```

- `media`: left, spanning the card's height; it doesn't shrink.
- `title`: top right, in `section-title` text style.
- `detail` (the default when `mobile` isn't set): one line each under the title, the column's `header` in `small`
  muted text, then the value. _Claude's call:_ the header is shown, because a bare "36" means nothing on its own. When
  the column has `hideHeader`, only the value is shown.
- `actions`: a full-width row at the bottom. _Claude's call:_ the cell's output goes in a `flex` row whose direct
  children share the width equally (`*:flex-1`), like `ProductCard`'s buttons. A cell that returns a fragment of
  buttons gets equal-width buttons; a cell that returns one wrapper element gets that wrapper at full width, and its
  own layout decides the rest. The prop docs say to return a fragment for equal-width buttons.
- `hidden`: left out of the card.
- A card with no `media` lets the title and details take the full width.

The default skeleton card has the same areas, with each column's `skeleton` shape in its area.

### Props added

```ts
type TableMobileRole = 'media' | 'title' | 'detail' | 'actions' | 'hidden';

// TableColumn<T, TId>
/** Where this column goes in the phone card when there's no `mobileItemRenderer`. Default `detail`. */
mobile?: TableMobileRole;

// TableProps<T, TId>
/** Below `md`, each row renders as this instead of the default card. There are no headings on phones, so the page
 *  provides any sort control. */
mobileItemRenderer?: (row: T) => ReactNode;
/** Below `md`, what each loading row shows instead of the default skeleton card. */
mobileItemSkeleton?: ReactNode;
```

`TableMobileRole` is exported with the other types.

### ProductTable

Passes `mobileItemRenderer={({ product, status }) => <ProductCard product={product} status={status}
onDelete={onDelete} />}` and `mobileItemSkeleton={<ProductCardSkeleton />}`. Nothing else changes.

### Figma (file `RzpYL4s3ZIFirMr1mCqTjc`), before the code

- **Table** set (122:205, now `State` = Default / Loading / Empty): add a `Viewport` property, `Desktop` / `Phone`.
  The current three become `Viewport=Desktop`. Add three `Viewport=Phone` variants at 320 px wide, with the people
  sample: Default (three default cards; name as `title`, role and age as `detail`), Loading (default skeleton cards),
  Empty (the bordered box holding the `Empty state` instance). The default card is built from a `Card` instance, not a
  new component, because code has no separate component for it.
- **Product table** set (123:1031): the same `Viewport` property; the three phone variants hold `Product card` and
  `Product card skeleton` instances, and the Empty state.
- The set descriptions mention the `mobile` roles, `mobileItemRenderer` and `mobileItemSkeleton`.
- `CLAUDE.md`'s component list doesn't change.

## Tests

`table.test.tsx` (phone via the viewport helper):

- Below `md`, rows render as list items inside a list named by the caption, and no `table` is rendered.
- From `md` up, the table renders as today (the existing tests, unchanged, cover this).
- Without a renderer: the `title` cell, `detail` header and value, `media` and `actions` cells are all shown; a
  `hidden` column isn't; a `hideHeader` detail shows only its value.
- With `mobileItemRenderer`: it is called once per row, and its output is shown in place of the default card.
- Loading: `loadingRows` hidden items, `aria-busy`, the status message; `mobileItemSkeleton` is used when given.
- Empty: `empty` is shown with no list.
- Changing the viewport after mount switches between table and list.

No page-level tests change: `routes/products.tsx` is still a placeholder, and wiring the page (and the brief's
filter-then-edit integration test) is separate work. Those tests run on the desktop default unless that work decides
otherwise.

`product-table.test.tsx`: below `md`, each product renders as a `ProductCard` (an article with the title as a heading),
Edit links to the edit page, and Delete calls `onDelete` with the product; loading shows card skeletons and no products.

## Verification

- Full suite, `tsc`, lint, Prettier and build pass.
- Screenshot the `Table` and `ProductTable` stories at 320 px and 1280 px, compare them with the Figma variants, fix
  whichever side is wrong. Switching the Storybook device picker changes the layout live.
- At 320, 375 and 400 px, nothing scrolls sideways and Edit/Delete are visible. axe shows no violations.

## Left to the builder

- Exact Tailwind classes for the default card's grid, and the spacing, as long as they match the Figma phone variants.
- Story names for the phone states. Stories don't lock the viewport (see the earlier "free the picker" change); a
  phone-specific story may say in its docs to pick a phone viewport.
