---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-19 # when the record was last updated
decision-makers: pawel
---

# 00014. How tables are built: a hand-written, config-driven `Table` in `components/ui`

## Context and Problem Statement

The product table is written by hand in three places. `ProductTable` writes the five headings, `ProductTableRow` the
five cells, and `ProductTableRowSkeleton` five skeleton cells. The column order and widths repeat in all three and can
drift apart. The app should be easy to extend with lists of other things later, such as users, carts or posts from
DummyJSON, and each of those would repeat the same markup again.

How should tables be built, so that a new list is mostly a description of its columns?

## Requirements

From the brief:

- A responsive table or cards, with loading, empty and error states.
- Sorting, filtering and pagination apply to the whole filtered result set. When any filter runs client-side,
  pagination does too ("Behavior that is easy to get wrong" in `CLAUDE.md`).
- Everything works with a keyboard, and the fields are labeled.
- "Visual polish is less important than meeting the requirements, correctness, and the clarity of your implementation."
  The author must be able to explain all of the code.

From the decision-maker (2026-12-18):

- The table lives in `components/ui`, and a feature uses it "just by providing some config options".
- The extension in mind is **lists of other things**. The table handles the sortable headings, the loading rows and the
  empty state itself.
- On phones the table becomes cards (decision-maker, 2026-12-18, `2026-12-18-table-phone-layout-design.md`). Below `md`
  (768 px), `Table` renders a list of cards. A feature can pass its own card through `mobileItemRenderer` and
  `mobileItemSkeleton`, so `ProductTable` passes `ProductCard` and `ProductCardSkeleton`. Without them, each column's
  `mobile` role (`media`, `title`, `detail`, `actions` or `hidden`) places it in a default card. This replaces the
  earlier note that the phone layout stays a list of `ProductCard`s outside the config.

From earlier records:

- `components/ui` imports nothing from `features/` (ADR 00003).
- Every component drawn in Figma matches its code one to one (`CLAUDE.md`, "Figma comes first for UI components").
- ADR 00009, open question 5, leans towards "no `className` from features". It isn't decided yet.

Inferred, not stated:

- _(inferred)_ No resizable, hideable or reorderable columns, row selection or sticky headers are needed. Nothing in the
  brief asks for them.

## Open Questions

None open. The scope questions were answered while the design was written.

## Considered Options

- **A. A hand-written `Table<T>` driven by a column config.** Each column has an `id`, a `header`, a `cell(row)`
  function, and optional `sortable`, `hideHeader`, `width` and `skeleton`. Widths and skeleton shapes are names that
  `Table` maps to classes. The table renders the headings, rows, skeleton rows and an empty slot, and it reports heading
  clicks through `onSortChange`. It never sorts or paginates the rows.
- **B. TanStack Table underneath, with our `Table` rendering it.** `@tanstack/react-table` 9.3.1 (2026-10-12, MIT,
  peer `react >= 18`) is a headless table library. It depends on `@tanstack/table-core` 9.3.1 and
  `@tanstack/react-store`. It provides column definitions, sorting, filtering, pagination, column visibility and
  resizing.
- **C. shadcn-style building blocks** (`Table`, `TableHeader`, `TableBody`, `TableRow`, …): styled wrappers around the
  HTML elements, assembled by hand in each feature.
- **D. Do nothing.** Keep writing `ProductTable`, a row and a row skeleton for every list.

|                                     | A. Config, hand-written | B. TanStack Table               | C. Building blocks | D. Nothing          |
| ----------------------------------- | ----------------------- | ------------------------------- | ------------------ | ------------------- |
| New dependency                      | No                      | Yes, 3 packages                 | No                 | No                  |
| A new list is…                      | A column config         | A column config, plus the hooks | Markup by hand     | Three files by hand |
| Column order in one place           | Yes                     | Yes                             | No                 | No                  |
| Skeleton rows from the config       | Yes                     | Written by us on top            | No                 | No                  |
| Sorting and pagination in the table | No (data layer does it) | Yes, would go unused            | No                 | No                  |
| Figma match (names, variants)       | One `Table` component   | One `Table` component           | One per element    | Per feature         |
| Needs a `className` from features   | No                      | No                              | Yes, for widths    | Yes                 |

## Recommendation

**A.** It's the smallest option that makes a new list "just a config", with no dependency and no API to learn beyond
our own (about 100 lines). Sorting and pagination have to run over the whole filtered set in the data layer anyway (brief
and `CLAUDE.md`), so B's main features would go unused. B is worth revisiting if resizable, hideable or reorderable
columns are ever needed. C and D keep the three-way repetition that started this.

## Decision Outcome

Chosen option: "A. A hand-written `Table<T>` driven by a column config", because it makes adding a list of other things
a matter of writing a column config, without a new dependency (decision-maker, 2026-12-18).

The decision-maker accepted this record on 2026-12-19, with the table and its tests in place.

### Consequences

- Good, because the column order, widths and skeleton shapes live in one place per list.
- Good, because `components/ui` stays free of product knowledge, and features never pass Tailwind classes to the table.
  That fits ADR 00009's open question 5, whichever way it's decided.
- Good, because the table is typed through generics: a `sort.column` that isn't a column id fails `tsc`.
- Bad, because a new width or skeleton shape needs a change in `components/ui`, and in Figma, before a feature can use
  it.
- Good, because a phone layout comes with every list: a default card from the columns' `mobile` roles, or the
  feature's own card through `mobileItemRenderer`.
- Bad, because `Table` reads the screen width through `matchMedia` and renders only the table or only the cards, so
  tests need a `matchMedia` stub (`src/testing/viewport.ts`, desktop by default). Rendering both and hiding one with CSS
  would avoid the stub, but put every link and button in the DOM twice.
- Bad, because if column resizing or hiding is needed later, it has to be written by hand, or this record superseded by
  one that adopts B.

### Confirmation

- `components/ui/table/table.tsx` exists with tests for headings, cells, sorting (including keyboard), loading and empty
  states, and stories that match Figma's `Table` component.
- `ProductTable` is a column config on `Table`. `ProductTableRow` and `ProductTableRowSkeleton` no longer exist.
- `npm test`, `npx tsc -b` and `npm run lint` pass.

## Pros and Cons of the Options

### A. A hand-written `Table<T>` driven by a column config

- Good, because there is no dependency, and the whole table can be read and explained in one file.
- Good, because the skeleton rows and the empty row come from the same config as the data rows.
- Neutral, because it does no sorting or pagination itself, which is what the data layer needs anyway.
- Bad, because every new table feature, such as row selection, is ours to write.

### B. TanStack Table underneath

- Good, because it's mature and covers sorting, pagination, visibility, resizing and more.
- Bad, because the features this app needs (sorting and pagination over the whole filtered set) live outside the table,
  so most of it would go unused.
- Bad, because it adds three packages and an API (`useReactTable`, row models, `flexRender`) that the author has to
  explain.
- Bad, because skeleton rows, the empty row and the Figma-matching markup still have to be written by us.

### C. shadcn-style building blocks

- Good, because they're the most flexible, and each element can be styled.
- Bad, because every list writes its headings, rows and skeletons by hand, so the repetition stays.
- Bad, because widths would be passed as `className` from features, against ADR 00009's leaning.

### D. Do nothing

- Good, because it's no work now.
- Bad, because every new list repeats three hand-written files, and the column order can drift between them.

## More Information

- npm registry (`npm view`, 2026-12-18): `@tanstack/react-table` 9.3.1, released 2026-10-12, MIT, peer `react >= 18`,
  dependencies `@tanstack/table-core` 9.3.1 and `@tanstack/react-store` ^0.11.2.
- Not verified: TanStack Table's gzipped bundle cost. It wasn't measured, because B wasn't chosen.
- Related records: [ADR 00002](00002-application-architecture-and-directory-structure.md) (folders),
  [ADR 00003](00003-architecture-linter.md) (import rules), [ADR 00009](00009-ui-component-library.md) (component
  library, and the open question about `className`).
