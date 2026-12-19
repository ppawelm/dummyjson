# Products page design

Approved on 2026-12-19. The decisions come from the questions answered that day. Items marked † were proposed by Claude
during those questions, and nobody objected. Items marked ‡ were settled while writing this document and haven't been
discussed.

## Why

`/` shows only a heading. The assignment is mostly about this page: a searchable, sortable, paginated list whose view
survives a refresh, with products that can be deleted and local changes that stay visible. Most parts exist, but nothing
connects them. The Figma page is also for the people reviewing the assignment, so it has to make sense without the repo.

## Goals

- Find products by title, category and price range, sort them, and page through the whole matching set.
- The URL restores the same view after a refresh, Back, Forward or a shared link.
- Delete a product after a confirmation, with a toast for the result, and the row back if the request failed.
- Every state is designed at phone and desktop size, and the code matches it.
- The app's real header replaces the plain one on every page after login.

## Not included

- The new product, edit and details pages. "New product", "Edit" and the product titles link to today's placeholders.
- Carrying the filters on links to those pages, for their "Back to products" link. Browser Back already restores the view.
  The form pages' design decides the rest. ‡
- Disabling Edit and Delete while a product is being saved (ADR 00007). It can only happen after saving a form, so it
  comes with the edit page. ‡
- A separate text for a catalog without any products. It takes 194 deletes to get there, and "No products match" shows. ‡
- Inter as a web font. Text is slightly narrower in the browser than in Figma.
- Changes to the sketches or the ADRs, and new packages. None is needed.

## Current state

Checked on 2026-12-19. Lint, the format check and all 322 tests pass.

| In the sketch          | Component                     | Gap                                                                                                                                 |
| ---------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Header, user, sign out | `AppHeader`                   | Not used: `AppLayout` uses `AppShell`. Phones can't sign out. The app drops the user's name after login                             |
| "Heads up" notice      | `Alert`, info                 | None                                                                                                                                |
| Title, "+ New product" | `PageHeader`                  | None                                                                                                                                |
| Filters                | `FilterBar`                   | No tests. Figma has no price error, no failed categories and no two-row layout. In Figma, `Price range` has no error state          |
| Sort by                | `FilterBar`                   | No option for the data layer's default order                                                                                        |
| "Showing 1-10 of 18"   | none                          | Missing                                                                                                                             |
| Table, cards           | `ProductTable`, `ProductCard` | No look for old rows while new ones load. The list doesn't say what is new or edited. In Figma, the card's badge sits in two places |
| Rows per page          | `Pagination`                  | The data layer always uses 10                                                                                                       |
| Delete, toast          | `ConfirmDialog`, `Toaster`    | No `Toaster` in the app. Focus is lost when the row is gone. The full list isn't loaded when the dialog opens (ADR 00007)           |
| Filters in the URL     | none                          | Planned in ADR 00004, not written                                                                                                   |

## The page

```text
DESKTOP, up to 1280 px, centered                          PHONE
┌──────────────────────────────────────────────────────┐  ┌──────────────────────────┐
│ [PC] Product Catalog              ◯ Emily [Sign out] │  │ [PC] Product… [Sign out] │
├──────────────────────────────────────────────────────┤  ├──────────────────────────┤
│ ⓘ DummyJSON only simulates changes. …                │  │ ⓘ DummyJSON only …       │
│ Products                             [+ New product] │  │ Products  [+ New product]│
│ Title [      ] Category [  ] Price [ ]–[ ] Sort by […]│  │ [ Search by title…     ] │
│ Clear filters                                        │  │ [Filters (2)] [Sort by ] │
│ Showing 1–10 of 194 products                         │  │ Showing 1–10 of 194 …    │
│ ⚠ refresh warning (only when needed)                 │  │ ┌ card ────────────────┐ │
│ ┌ table ───────────────────────────────────────────┐ │  │ └──────────────────────┘ │
│ └──────────────────────────────────────────────────┘ │  │  …                       │
│ Rows per page [10]        [Previous] 1 2 3 … [Next]  │  │ [Previous] Page 1… [Next]│
└──────────────────────────────────────────────────────┘  └──────────────────────────┘
```

- **Width:** at most 1280 px, centered, with 16 px side padding on phones and 24 px from 768 px. The header's content
  lines up with it, and its border runs across the whole window. Every page after login gets this width.
- **768 to about 1000 px:** the table, with the filters on two rows. †
- **Below 768 px:** one card per row. † The "Filters" button is as wide as its text, and "Sort by" takes the rest of the row, so
  "Price, low to high" is readable on a 320 px phone. ‡
- "Clear filters" sits at the end of the filter row on desktop, and in the "Filters" panel on phones, as it does today.

### Text

| Where                  | Text                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Header                 | The first name, such as "Emily" (from 768 px). Sign out                                                                       |
| Notice                 | DummyJSON only simulates changes. What you create, edit or delete stays in this tab until you refresh the page or sign out. ‡ |
| Title and button       | Products. New product, at both sizes ‡                                                                                        |
| Fields                 | Title (Search by title…), Category (All categories), Price ($) (min, max), Sort by                                            |
| Sort by                | Default order / Title, A to Z / Title, Z to A / Price, low to high / Price, high to low                                       |
| Filter buttons         | Clear filters. On phones: Filters, or Filters (2)                                                                             |
| Count                  | Showing 1–10 of 194 products. / Showing 1 of 1 product / No products ‡                                                        |
| Loading, updating      | Loading products…                                                                                                             |
| Price isn't a number   | Enter prices as numbers, such as 5 or 9.99.                                                                                   |
| Minimum above maximum  | The minimum can't be higher than the maximum.                                                                                 |
| Categories failed      | Could not load the categories. Try again                                                                                      |
| No match               | No products match. Try another title, or clear the filters. Clear filters                                                     |
| Nothing loaded         | Could not load the products. Check your connection and try again. Try again                                                   |
| Refresh failed         | Could not refresh the products. You're seeing the last loaded list. †                                                         |
| Pagination             | Rows per page, Previous, Next. On phones: Page 1 of 20                                                                        |
| Delete dialog          | Delete Apple? / It disappears from the catalog until you refresh the page. DummyJSON does not really delete it.               |
| …for a created product | Delete Banana Bread? / You created it in this session, so it will be gone for good. ‡                                         |
| Dialog buttons         | Cancel, Delete                                                                                                                |
| Toast, deleted         | Product deleted / Apple stays out of the list until you refresh the page. ‡                                                   |
| …for a created product | Product deleted / Banana Bread is gone for good. ‡                                                                            |
| Toast, failed          | Product not deleted / Apple was put back. Please try again. ‡                                                                 |

The count has no full stop in the app. Categories show their readable name everywhere, such as "Mens Shirts". The code,
`mens-shirts`, shows only until the names arrive, or if they fail to load.

### States

| State               | What shows                                                                         | Where focus goes                                                                       |
| ------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Default             | Rows in DummyJSON's order, with products created in this session on top            | Unchanged                                                                              |
| Filters active      | The matching rows, and their total                                                 | Unchanged                                                                              |
| Loading             | 5 grey rows, no page buttons. First visit, a new or cleared search, or "Try again" | Unchanged. After "Try again", the count line                                           |
| Updating            | The old rows, faded and not clickable. Headings and page buttons still work        | Unchanged                                                                              |
| No products match   | The message with "Clear filters", no page buttons                                  | Unchanged. After "Clear filters" in the message, the count line ‡                      |
| Nothing loaded      | The message with "Try again" instead of the table, `role="alert"`                  | Unchanged                                                                              |
| Refresh failed      | A warning above the rows, which stay usable, `role="status"`                       | Unchanged                                                                              |
| Wrong price range   | A message under the prices. The list keeps its last valid prices                   | Unchanged                                                                              |
| Categories failed   | A hint under the field, and "Try again". The other filters work                    | Unchanged. When "Try again" works, the Category field, because the button disappears ‡ |
| Delete dialog       | The dialog over the page                                                           | Cancel. Cancel and Escape return it to the Delete button                               |
| Product deleted     | The row is gone at once. The toast comes when the request succeeds                 | The count line                                                                         |
| Product not deleted | The row is back, with an error toast                                               | Stays on the count line                                                                |

- The count line is a live region, so screen readers hear a new count after a search, a delete or a page change. It
  also says "Loading products…" itself, while the grey rows or the faded old rows show. The table stays silent. ‡
- Grey rows are never shown for another page, sort order, category or price. Those keep the old rows (ADR 00007). Today the data
  layer shows grey rows after a price limit is removed, so that gets fixed. A title search never borrows rows. ‡
- The old rows never have a "New" or "Edited" badge: after a local change the app already holds all products, so another page
  needs no request. ‡
- The count line shows a focus ring for keyboard users. ‡
- On phones, the price message and the categories hint are inside the "Filters" panel. A wrong price range isn't counted
  in "Filters (2)", because it isn't applied. ‡

### Behavior

**The URL** holds `q`, `category`, `minPrice`, `maxPrice`, `sortBy`, `order`, `page` and `pageSize`.

- Defaults are left out, so the first view is `/`. `order` appears only as `order=desc`. ‡
- A value that makes no sense is ignored: a price that isn't a number, a minimum above the maximum, an unknown sort
  column, or a page size other than 10, 20 or 50. ‡
- A page past the end shows the last page, and the URL is corrected without a new history step (ADR 00007).
- Choosing a page, sort order, category or page size adds a history step. Typing doesn't. †
- Any change of a filter, the sort order or the page size goes back to page 1. †
- "Clear filters" clears the title, category and prices. It keeps the sort order and the page size. †

**Typing** a title or a price applies 300 ms after the last key press.

- Choosing a category, a sort order or a page within those 300 ms also applies what was typed. Nothing typed is lost. ‡
- Leaving the page cancels what hasn't been applied yet, so it can't pull the user back. ‡
- Back and Forward put the URL's values into the fields. ‡

**Changing the page** scrolls to the count line and leaves focus on the button. **After a confirmed delete,** the page scrolls to the
count line only if it's out of view, so the focused line can be seen. The dialog library doesn't scroll by itself. ‡

**Deleting** follows ADR 00007:

1. Opening the dialog loads the full list in the background.
2. "Delete" closes the dialog and removes the row at once.
3. A product created in this session is removed without a request.
4. If the session has expired, the login page opens with its own warning, and no toast shows. ‡

**The user's name** is the `firstName` from the login response, kept in `sessionStorage` next to the token and cleared with
it. Someone who signed in before this change sees no name until the next login. "Sign out" doesn't depend on the name.

## Component changes

| Component       | Change                                                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `AppHeader`     | Phones show "Sign out" instead of the user icon. Content up to 1280 px. "Sign out" also shows without a name                             |
| `AppShell`      | Removed, with its links. The logo leads to the products, and "New product" is on the page                                                |
| `Table`         | New state `updating`: faded rows that can't be clicked or focused                                                                        |
| `Input`         | Figma only: an invalid field that holds a value                                                                                          |
| `Pagination`    | Figma only: "…" and the last page, as in the code                                                                                        |
| `Price range`   | Figma only: an error state at both sizes                                                                                                 |
| `ConfirmDialog` | Code only: the caller can say where focus goes after a confirmed delete                                                                  |
| `Field`         | Code only: the hint in small text, as in Figma                                                                                           |
| `Toast`         | Code only: the close button is 44 px on phones                                                                                           |
| `FilterBar`     | "Default order". The categories hint with "Try again". In Figma also: price error, two rows at 768 px, readable names, full sort labels  |
| `ProductTable`  | `updating`, no sorted heading in the default order, readable category names                                                              |
| `ProductCard`   | Readable category names. Figma only: the badge next to the title, as in the code                                                         |
| `ProductList`   | New, in `features/products`: the count line, the refresh warning, the table or the error message, and the pagination. 6 states × 2 sizes |
| `DeleteProduct` | New, in `features/products`: the dialog and its toasts. It has no look of its own, so Figma shows it as a block of existing components ‡ |

`ProductList` gets its data through props, so its stories need no requests. `DeleteProduct` uses `useDeleteProduct`.

Outside the components:

- `features/products/model/filters.ts` turns the URL into filters and back. `hooks/use-product-filters.ts` connects it to the
  router and holds what is being typed.
- The list requests and their cache keys take the page size.
- Each row of `useProducts` says if it's new or edited.
- `Toaster` goes around all routes, in `RootLayout`. ‡

## The Figma page

"Products (draft)", after "Login (draft)", from top to bottom:

1. **Introduction:** what the page is for.
2. **Sketch:** an unedited copy of [node 2:2](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=2-2).
3. **Changed since the sketch:** "Sign out" and its phone button, "Emily", "New product" on phones, "Default order", the
   readable category names, one notice text for both sizes, the 1280 px limit, larger phone buttons, and the states the
   sketch doesn't have.
4. **Main decisions:** the reasons for the faded rows, the price message, where focus goes, the notice, and no "Refresh"
   button.
5. **Screens:** the 12 states above, at 1280 and 390 px, with notes on focus and screen readers. "Wrong price range" and
   "Categories failed" show the open "Filters" panel on phones. One more screen shows the filters at 768 px.

The examples use real DummyJSON products. The "Filters active" screen repeats the sketch: groceries up to $5, sorted by
price, 18 products. That's DummyJSON's 17 and one created in the session, "Banana Bread".

## Approaches

- **A thin route with `ProductList` and `DeleteProduct` (chosen).** Most states can be seen and tested without the whole
  page. It means two more components.
- **One `ProductCatalog` component that holds everything.** One component for one page, but every test and story would set
  up the whole page.
- **Everything in the route.** The fewest files, but a route has no stories and would hold rules that belong to the
  products feature.

## Order

Figma, then shared components in code, then the page in code. Each stage ends with the user's approval.
