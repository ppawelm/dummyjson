# Generic Table, and ProductTable built on it: design

Full design. The decision-maker (pawel) chose the approach on 2026-12-18 (a hand-written, config-driven table) and
asked for an ADR to record it. The rest of this document was played back to them, and they said "go".

## Intent

Today the product table is written by hand in three places: `ProductTable` writes the five headings,
`ProductTableRow` writes the five cells, and `ProductTableRowSkeleton` writes five skeleton cells. The column order and
widths are repeated in all three, and they can drift apart.

The app should be easy to extend with **lists of other things** later, such as users, carts or posts from DummyJSON.
A generic `Table` in `components/ui` takes a **column config** and renders the headings, the rows, the loading rows and
the empty state. A new list is then mostly a config. `ProductTable` becomes the first such config.

Following the rule in `CLAUDE.md`, Figma is updated first and the code is built to match it one to one.

## Goals

1. **ADR first.** Draft `.ADL/00014-…` with the `/adr` skill: how tables are built. It covers the options below
   (hand-written config, TanStack Table, building blocks) with A recommended. Status stays `proposed` until the
   decision-maker accepts it.
2. **Figma** (file `RzpYL4s3ZIFirMr1mCqTjc`):
    - On "Components · Page parts (draft)", next to Table header cell and Table cell, add a **`Table`** component.
      Its variant is `State` = Default / Loading / Empty. It has a bordered, rounded frame (today's `rounded-xl border`),
      a header row of `Table header cell` instances, and a body:
        - Default: rows of `Table cell` instances with neutral sample content (not products).
        - Loading: rows whose cells hold `Skeleton` instances in the named shapes (see goal 3).
        - Empty: the header row, then one full-width row holding an `Empty state` instance.
    - The block's description lists the column options (`width`, `skeleton`, `sortable`, hidden header) and says the
      table never sorts or paginates the rows itself.
    - On "Components · Product parts (draft)", rebuild **Product table** as a `Table` instance with the product columns,
      in the Default and Loading states. **Remove "Product table row"**, and its skeleton if Figma has one.
    - Update the component lists in `CLAUDE.md` to match.
3. **`components/ui/table/table.tsx`**: `Table<T>`.
    - Props:
        - `caption: string`: rendered visually hidden, as today.
        - `columns: TableColumn<T>[]`
        - `rows: T[]`, `getRowKey: (row: T) => string | number`
        - `loading?: boolean`: renders `loadingRows` skeleton rows (default 5) in place of the data rows, sets
          `aria-busy` on the table, and shows a visually hidden `role="status"` message ("Loading {caption}") next to
          the table, as `Skeleton`'s doc comment asks.
        - `empty?: ReactNode`: rendered in one row whose cell spans all columns, when `rows` is empty and not loading.
          The header row stays visible.
        - `sort?: { column: <a sortable column's id>; direction: 'ascending' | 'descending' }`, and
          `onSortChange?: (sort) => void`.
    - A column, `TableColumn<T>`:
        - `id: string`: stable key, and what `sort.column` refers to.
        - `header: string`
        - `cell: (row: T) => ReactNode`
        - `sortable?: boolean`: the heading becomes `TableHeaderCell`'s sort button. Clicking an unsorted column
          sorts it ascending, and clicking the sorted column flips the direction (today's behavior).
        - `hideHeader?: boolean`: the heading text is visually hidden, as the image column's is today.
        - `width?: 'auto' | 'fit' | 'thumbnail'`: named widths, mapped to classes inside `Table` (today `w-px` for
          fit and `w-16` for the thumbnail). Default `auto`.
        - `skeleton?: 'text' | 'short-text' | 'badge' | 'thumbnail' | 'buttons'`: the shape of the loading cell, mapped
          to today's skeleton sizes (`w-4/5`, `w-15`, `w-20`, `size-10`, `h-8 w-30`). Default `text`.
    - Built from the existing `TableHeaderCell`, `TableCell` and `Skeleton`. The wrapper (`overflow-x-auto rounded-xl
border`), the header border and the row borders (`border-b last:border-b-0`) move from the product files into
      `Table`.
    - Features never pass Tailwind classes to `Table`. Widths and skeleton shapes are names, so the table follows
      ADR 00009's leaning towards "no `className` from features", whichever way that is decided.
4. **`ProductTable`** stays in `features/products/components/product-table/` as a thin feature component:
    - Props: `items: { product: Product; status?: ProductStatus }[]`, `loading?`, `empty?`, `sort: ProductSort`,
      `onSortChange: (sort: ProductSort) => void`, `onDelete: (product: Product) => void`.
    - It holds the product column config: image (hidden heading, thumbnail width and skeleton), title (sortable, a
      `TextLink` to the details page plus `ProductStatusBadge`), category (`Badge`, badge skeleton), price (sortable,
      `formatPrice`, short-text skeleton) and actions (fit width, Edit `ButtonLink` and Delete `Button`, buttons
      skeleton). The cells render the same as today's `ProductTableRow`.
    - It converts between `ProductSort` (`'price-asc'`) and the table's `{ column, direction }`. The URL format and
      `ProductSort` don't change.
5. **Delete** `ProductTableRow` and `ProductTableRowSkeleton`, with their stories. Their tests move to `ProductTable`.
6. **Stories:**
    - `Table`: Default, Sorted, Loading, Empty. Use neutral sample data, not products, to show it's generic.
    - `ProductTable`: With products (including New and Edited rows), Loading, Empty.
7. **Tests** (Vitest + Testing Library, ADR 00011), written first:
    - `Table`:
        - Headings and cells come from the config, in order.
        - A hidden heading is in the accessibility tree but not visible.
        - Clicking an unsorted sortable heading calls `onSortChange` with ascending, and clicking the sorted one flips
          it. The heading has the right `aria-sort`.
        - A column that isn't sortable has no button.
        - `loading` shows `loadingRows` skeleton rows and no data rows, sets `aria-busy`, and shows the status message.
        - `empty` shows only when there are no rows and the table isn't loading.
    - `ProductTable`: the moved row tests (the title links to the details page and Edit to the edit page, five cells
      per row, the status badge shows only when there is a status), Delete calls `onDelete` with the product, and
      clicking Price while sorted `price-asc` calls `onSortChange('price-desc')`.
8. **Check against Figma:** screenshot the `Table` and `ProductTable` stories at 1280 px, compare them with the new
   Figma nodes, and fix whichever side is wrong. Run axe on the stories.

## Non-goals

- The phone layout. `ProductCard` stays as it is, and the config doesn't drive cards.
- Sorting, filtering or paginating inside `Table`. Those run over the whole filtered set in the data layer, as the brief
  requires, and `Table` only reports which heading was clicked.
- The error state. A failed request replaces the whole list with an `Alert` or an error `EmptyState` on the page, not
  inside the table.
- Column resizing, hiding or reordering, row selection, and sticky headers.
- Wiring the table to the products page. `routes/products.tsx` is still a placeholder, and the page is separate work.

## Constraints

- `components/ui` knows nothing about products. `Table` is generic over the row type, and all product knowledge stays
  in `ProductTable` (ADR 00003's import rules).
- No new dependency.
- Each Figma component and its code match one to one: the names, the variants as props, the slots and the states.
  `Table` has no variant or option that Figma doesn't show.
- Keyboard and screen reader behavior stays as it is today: sort buttons in the headings, `aria-sort`, a caption, and
  the hidden "Image" heading.

## Approaches

1. **A hand-written `Table<T>` driven by a column config (chosen).** It's about 100 lines and typed through generics.
   It's built on the existing cells, and it removes the three-way repetition. It has no dependency, and it's easy to
   explain.
2. **TanStack Table underneath, with our `Table` rendering it.** It gives sorting, pagination and column visibility
   for free. But sorting and pagination already happen outside the table, so most of it would go unused, and it adds a
   dependency to justify. It's worth revisiting if resizable or hideable columns are ever needed.
3. **Building blocks like shadcn's (`Table`, `TableRow`, `TableBody`, …).** Dropped: they aren't config-driven, so
   every new list would write its markup by hand again.

## Visible change

None in the app, because no page shows the table yet. In Storybook, the `Table` stories are added, the product row
stories go, and the `ProductTable` stories look the same as now.

## Calls made by Claude (check these)

- Widths and skeleton shapes are named options, not classes. A new list that needs a new width or shape adds a name to
  `Table` (and to Figma) first.
- The header row stays visible in the empty state, so the layout doesn't jump when results come back.
- The default number of loading rows is 5. A page can pass `loadingRows` to match its page size.
- `ProductTable` takes `items: { product, status? }[]`, because the status comes from the session overlay and isn't a
  field of `Product`.
- The error state stays on the page, not in `Table`.
- `ProductTable` keeps `ProductSort` and converts it, rather than changing the URL's sort format.
- The ADR is numbered 00014, after 00013.
- The code doesn't wait for ADR 00014 to be accepted, just as the code for ADRs 00009 to 00013 didn't. The decision-maker
  has already picked option A. The ADR is drafted first, and accepting it is a follow-up.
- A hidden heading (`hideHeader`) stays a plain `<th scope="col">` with a visually hidden span, rendered inside
  `Table` as `ProductTable` does today. `TableHeaderCell` doesn't change, so its Figma component, stories and tests
  stay as they are.
- Claude edits Figma through the Figma MCP and does the screenshot check, as for the earlier components.
- The work continues on the current branch (`demo/shadcn-basics`), on top of its uncommitted components.

## Left to the builder

- The exact TypeScript typing, as long as a `sort.column` that isn't a sortable column's id fails `tsc`, or at least a
  column id that doesn't exist does.
- The exact Tailwind classes and the story names, as long as they match Figma.
- The neutral sample data in the `Table` stories.
- The wording of the loading status message.
