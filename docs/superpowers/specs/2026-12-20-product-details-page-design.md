# Product details page design

Written on 2026-12-20. The user decided the points marked †. Points marked ‡ were proposed in the conversation, and the user
let them stand without discussing them. Points marked § were settled while writing this document and **haven't been
discussed**. The rest comes from the sketch, the assignment or an ADR.

## Why

The assignment lists `/products/:id` as optional, and ADR 00002 puts it in scope. The product titles in the list already link to
it, but it shows only a heading with the id.

## Goals

- One product with its images, price, description and read-only facts, and with "Edit product" and "Delete".
- Changes made in this session win over DummyJSON's data.
- The way back leads to the exact list the user came from, also after going on to the edit form.
- Every state is designed at phone and desktop size, and the code matches it.

## Not included

- Brand, SKU, size, weight, tags, discount and reviews. ‡
- The product's id, "#16" in the sketch. A created product has the id -1, and the edit form left it out for the same reason. §
- A message when a background refresh fails. The product stays. ‡
- Showing the list's copy of a product while the request runs. §
- Moving focus after a page change. No page of this app does it yet, so it's a decision for the whole app.
- New packages.

## Current state

| In the sketch                              | Component                   | Gap                                                                                               |
| ------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------- |
| "Back to products", filters kept           | `PageHeader`, `back`        | On the way to the edit form, the list's address is lost, so the form leads to the unfiltered list |
| Title and badge                            | `PageHeader`, status badge  | No place for a badge. The sketch has the title beside the image on desktop                        |
| Large image                                | `ImageGallery`, `Thumbnail` | Always 240 px. The sketch has about 480 px, and the full width on phones                          |
| Small images as buttons                    | `ImageGallery`              | None. Not used by any page yet                                                                    |
| Category, price, description               | `Badge`, `Text`             | None                                                                                              |
| Rating, stock, shipping, warranty, returns | `DetailsRow`                | Not used by any page yet. The app drops these fields when it reads the answer                     |
| The same facts for an edited product       | `useProduct`                | An edited product comes from the local changes, with no request, so there are no facts            |
| "This product only lives in this tab"      | `Alert`                     | None                                                                                              |
| Delete, then back to the list              | `DeleteProduct`             | It can't tell the page that a delete started. A deleted product is "not found" at once            |
| Edit and Delete during a save (not drawn)  | `Button`                    | `useProduct` doesn't say that a product is new, edited or being saved                             |
| Loading, not loaded, not found             | `ProductLoader`             | It always shows the form's skeleton                                                               |

## The page

```text
DESKTOP, from 768 px                              PHONE
‹ Back to products                                ‹ Back to products
Chanel Coco Noir Eau De                           Chanel Coco Noir Eau De
┌──────────────┐  [Fragrances]                    ┌────────────────┐
│              │  $129.99                         │     image      │
│    image     │  Description                     └────────────────┘
│              │  Coco Noir by Chanel is an …     ▣ ▣ ▣
└──────────────┘  Details                         [Fragrances]
▣ ▣ ▣             Rating      4.26 / 5            $129.99
                  Stock       58 left             Description …
                  …                               Details …
                     [Delete] [Edit product]      [ Edit product ]
                                                  [ Delete       ]
```

- The title goes across the top, as on every other page. † The badge of a new or edited product stands beside it, and goes below a title that fills the line. §
- Two equal columns from 768 px, 24 px apart. † Below that, one column with 16 px between the parts.
- The large image is a square as wide as its column, up to 480 px. † The small images stay 72 px and wrap. At 768 px it is 348 px.
- The right column, from top to bottom: category, price, description, details, the note for a created product, the buttons.
  24 px between the groups; 8 px between category and price and between a heading and its text. §
- The reading order in the code is the same at every size. † Only the two buttons swap on phones, as in the product form.
- "Edit product" is the primary button and "Delete" an outline one. On phones they fill the width, with the main one on top.

### Text

| Where                   | Text                                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| Title (`h1`)            | The product's title. "Product details" while loading, not loaded and not found ‡                           |
| Browser tab ‡           | Apple · Product Catalog. Product details · Product Catalog, while there is no product                      |
| Back link               | Back to products                                                                                           |
| Badge                   | New / Edited                                                                                               |
| Category                | Its name, such as Groceries. Its code until the names are loaded, or if they don't load ‡                  |
| Price                   | $1.99                                                                                                      |
| Headings (`h2`)         | Description / Details                                                                                      |
| Rating                  | 4.19 / 5                                                                                                   |
| Stock                   | 8 left. Out of stock, at 0 ‡                                                                               |
| Shipping                | Ships in 2 weeks (DummyJSON's text)                                                                        |
| Warranty                | 3 year warranty (DummyJSON's text)                                                                         |
| Returns                 | 90 days return policy (DummyJSON's text)                                                                   |
| Facts loading §         | Loading details…                                                                                           |
| Facts failed †          | Could not load the details. / Try again                                                                    |
| Created product ‡       | This product exists only in this tab. Refreshing the page or signing out removes it.                       |
| Buttons                 | Edit product / Delete                                                                                      |
| Images (screen readers) | Apple. With several: Chanel Coco Noir Eau De, image 2 of 3. Buttons: Show image 2                          |
| Loading, errors         | The texts of `ProductLoader`, unchanged: Loading product… / Could not load the product / Product not found |
| Dialog and toasts       | The texts of `DeleteProduct`, unchanged                                                                    |

A missing description leaves out its heading. ‡ A missing fact leaves out its row, and with no facts at all, "Details" is left out.

### States

| State           | What shows                                                                    | Where focus goes                                       |
| --------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------ |
| Product         | Everything, with several images. Pressing a small image changes the large one | Unchanged. After a small image is pressed, stays on it |
| Edited          | The values from this session, the badge, and DummyJSON's facts                | Unchanged                                              |
| New             | The badge and the note. No "Details"                                          | Unchanged                                              |
| Loading         | "Product details", "Loading product…" and grey blocks in the page's layout    | Unchanged. After "Try again", this line                |
| Not loaded      | "Product details" and the message with "Try again", `role="alert"`            | Unchanged                                              |
| Not found       | "Product details" and the message with "Go to products"                       | Unchanged                                              |
| Details loading | An edited product, with "Loading details…" and five grey rows under "Details" | Unchanged. After "Try again", this line §              |
| Details failed  | An edited product, with the message and "Try again" under "Details" †         | Unchanged                                              |
| Being saved     | "Edit product" and "Delete" are blocked, but can still be focused ‡           | Unchanged                                              |
| Delete asked    | The dialog over the page                                                      | Cancel. Cancel and Escape return it to "Delete"        |

"Loading details…" and the message are in a live region, so a screen reader hears both. § After a delete, the list shows: its states are
on the "Products" page in Figma.

## Behavior

- **The facts** come from `GET /auth/products/:id`, the request that loads the product. An edited product shows at once from the local
  changes, and the same request loads only its facts. † A created product sends no request.
- **One cache entry** per product, fresh for 10 seconds, shared with the edit form. † The form still sends no request for an edited product.
- **A fact with an unexpected type** counts as missing, so it can't turn the whole page into an error. §
- **The way back.** On the list, a link stores the list's address. On any other page, a link passes on the address it received. † So the form
  opened from this page leads to the filtered list with "Back to products", Cancel and a save. † Without an address, all lead to `/`.
- **Back after a save** opens this page again, with the new values: the history is list, details, list. §
- **Deleting:** †
    1. The dialog is the one from the list, and it starts loading the full list when it opens.
    2. On confirm, the list opens at once and takes this page's place in the history, so Back doesn't lead to the deleted product. ‡
       An older visit to the same product further back in the history shows "Product not found". §
    3. Until the list is on screen, the product stays, with blocked buttons. "Product not found" never shows in between. ‡
    4. The toast comes with DummyJSON's answer. If the delete failed, the product is back in the list.
- **An id that isn't a whole number** is "not found", without a request, as in the edit form.
- **The gallery** goes back to the first image when the address changes to another product. §

## Component changes

| Component                                | Change                                                                                                                 |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `Thumbnail`                              | `large` fills its parent's width instead of 240 px, and its placeholder icon is 40 px §. Only the gallery uses it      |
| `PageHeader`                             | A place for a badge beside the title. Nothing changes without one                                                      |
| `ImageGallery`                           | As wide as its parent, up to 480 px                                                                                    |
| `ProductLoader`                          | The page gives it the skeleton. Its figure in Figma shows both                                                         |
| `DeleteProduct`                          | Code only: it can tell the page that a delete was confirmed, and `focusAfterDelete` is optional                        |
| `ProductDetails`                         | New, in `features/products`: everything under the page header                                                          |
| `ProductDetailsSkeleton`                 | New, in `features/products`                                                                                            |
| `useProductDetails`                      | New hook: the product with its status and whether it's being saved, its facts, and whether those are loading or failed |
| `RouterLink`, `useProductFormNavigation` | Share one rule for the list's address                                                                                  |

`ProductDetails` gets everything through props, so its stories need no requests.

## The Figma page

"Product details (draft)", after "Product form (draft)", for a reader who hasn't seen the repo:

1. **Introduction**
2. **Sketch:** an unedited copy of [node 35:2](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=35-2)
3. **Changed since the sketch:** the title across the top, the category under the image on phones, no "#16", "Sign out" and "Emily", readable
   category names, the note's wording, and the states the sketch doesn't have
4. **Main decisions:** the local changes win, the facts have their own loading and error, the way back, what happens on a delete
5. **Screens:** the 10 states above at 1280 and 390 px, with notes on focus and screen readers, and "Product" at 768 px

"Product" shows Chanel Coco Noir Eau De, which has three images. "Edited" and the states after it show Apple, and "New" shows Banana Bread.

## Documents

- `README.md`: a section on this page, and the way back to the list.
- ADR 00016: a short dated note on what a link stores. † The decision doesn't change.
- `CLAUDE.md`: the status and the list of Figma pages, after asking the user.

## Approaches

**Where the facts come from**

1. **Their own hook on the same request (chosen).** † `useProduct` stays as it is for the edit form. It costs one more hook.
2. **The facts on every product.** An edited product could keep a copy, with no extra request. But the form, the local changes and the
   writes would carry fields that nobody can edit, and the copy would never be refreshed.

**How the list's address reaches the form**

1. **The app's link passes it on (chosen).** † One rule in `RouterLink` covers every page.
2. **The details page adds it to its own link.** Every page between the list and the
   form would have to remember it, and the shared links would need a new prop only for this.

**Where the form leads when it was opened from this page**

1. **The filtered list (chosen).** † Saving works the same from everywhere.
2. **This page.** You see the edit at once, but the form needs two versions of its back link and its save.

**Where the title goes**

1. **Across the top (chosen).** † The same place as on every page, and the full width for long titles.
2. **Beside the image, as in the sketch.** It can't use `PageHeader`.
