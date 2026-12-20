# Product form design

Written on 2026-12-20, while the user was asleep. They asked for the recommended option at every question and for the work to go
on without approvals. **They approved this design later that day, after the form was built.** Items marked ‡ go beyond the
sketch, the brief, an ADR or an existing pattern.

## Why

`/products/new` and `/products/:id/edit` show only a heading. The data layer can create and update products, but no page uses
it, and the integration test that the assignment requires records its edit in the store instead of saving a form.

## Goals

- One form for both pages. It creates a product, or changes one, and returns to the exact list the user came from.
- Clear messages tied to their fields, and nothing typed is lost when a save fails.
- Every state is designed at phone and desktop size, and the code matches it.
- The required integration test goes through the form.

## Not included

- A warning before leaving with unsaved changes. See "Decisions". ‡
- Uploading images, changing their order, and a limit on the length of a text.
- Sending only the changed fields. The whole form is sent, because the local copy needs whole products (ADR 00007).
- Moving focus after a page change. No page of this app does it yet, so it's a decision for the whole app. ‡
- The product details page, and new packages.

## Current state

| In the sketch                     | Component            | Gap                                                                                                             |
| --------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------- |
| Header, "Back to products", title | `PageHeader`, `back` | The list's links don't say which list they came from (ADR 00016, proposed)                                      |
| "#16 · Apple · groceries"         | none                 | Left out, see "Changed since the sketch"                                                                        |
| Title, Price, Category            | `Field` and controls | None. `Input` takes the `$`                                                                                     |
| Description                       | `Textarea`           | None                                                                                                            |
| Image rows                        | `ImageUrlRow`        | Figma has no empty or invalid row. The code can't give the field focus, and loads a picture for every key press |
| "+ Add image URL"                 | `Button`, link       | None                                                                                                            |
| Cancel, Save changes              | `Button`             | None                                                                                                            |
| Toasts                            | `Toaster`            | No "Try again" button, which ADR 00007 asks for                                                                 |
| The list during a save            | `ProductTable`, card | "Edit" and "Delete" aren't blocked, which ADR 00007 asks for                                                    |
| Loading, load error, not found    | `EmptyState`         | No skeleton for the form. Texts exist in Figma                                                                  |

## The page

```text
DESKTOP, from 768 px                                      PHONE
‹ Back to products                                        ‹ Back to products
Edit product                                              Edit product
Title *                     Price ($) *   Category *      Title *
[ Apple                  ]  [$ 1.99    ]  [Groceries ⌄]   Price ($) *
Description                 Images *                      Category *
[                        ]  ▣ [https://…            ] ✕   Description
[                        ]  ▣ [https://…            ] ✕   Images *
[                        ]  The first image is the …      + Add image
[                        ]  + Add image                   [ Save changes ]
───────────────────────────────────────────────────────   [ Cancel       ]
                                  [Cancel] [Save changes]
```

- Two equal columns from 768 px, 24 px apart. Price and Category share the right one, 2 to 3, 16 px apart. The description is as
  tall as the images beside it, and at least 160 px. Below 768 px, everything is in one column with 16 px between fields.
- The order in the code is the reading order at both sizes: Title, Price, Category, Description, Images.
- The line above the buttons is only on desktop, as in the sketch. On phones the main button comes first, like in the dialogs.

### Text

| Where                        | Text                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Titles                       | New product / Edit product                                                                                          |
| Back link                    | Back to products                                                                                                    |
| Labels                       | Title, Price ($), Category, Description, Images. All but Description have a star                                    |
| Placeholders                 | 0.00 / Choose a category / https://                                                                                 |
| Image row                    | Image 1 address (screen readers), Remove image 1                                                                    |
| Under the images             | The first image is the thumbnail in the list. / Add image                                                           |
| Buttons                      | Create product or Save changes. Cancel. While saving: Creating… or Saving…                                          |
| Title empty                  | Enter a title.                                                                                                      |
| Price empty                  | Enter a price.                                                                                                      |
| Price isn't a number         | Enter the price as a number, such as 5 or 9.99.                                                                     |
| Price is 0 or less           | The price must be more than 0.                                                                                      |
| Price has 3 or more decimals | Use at most 2 decimals, such as 9.99.                                                                               |
| Category empty               | Choose a category.                                                                                                  |
| Image empty                  | Enter an image address.                                                                                             |
| Image isn't an address       | Enter a full address that starts with https:// or http://.                                                          |
| Categories loading           | Loading categories… (in the field)                                                                                  |
| Categories failed            | Could not load the categories. Try again                                                                            |
| Product loading              | Loading product…                                                                                                    |
| Product not loaded           | Could not load the product / Check your connection and try again. / Try again                                       |
| Product not found            | Product not found / It may have been deleted, or the address is wrong. / Go to products                             |
| Toast, created               | Product created / Banana Bread is saved for this session only. DummyJSON does not keep it.                          |
| Toast, updated               | Product updated / Apple is saved for this session only. DummyJSON does not keep the change.                         |
| Toast, not created           | Product not created / Banana Bread was not added. "Try again" opens the form with what you typed. / Try again       |
| Toast, not updated           | Product not updated / The changes to Apple were undone. "Try again" opens the form with what you typed. / Try again |

The toast for a failed update names the product as the list shows it, so with its old title.

### States

| State                     | What shows                                                                              | Where focus goes                                                 |
| ------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| New product               | Empty fields and one empty image row                                                    | Unchanged                                                        |
| Errors                    | A message under each wrong field, after the main button was pressed                     | The first wrong field                                            |
| Saving                    | The button says "Saving…", until the list's code has loaded                             | Stays on the button                                              |
| Edit product              | The product's values                                                                    | Unchanged                                                        |
| Loading                   | "Loading product…" above grey blocks in the form's layout                               | Unchanged. After "Try again", this line                          |
| Not loaded                | The message with "Try again", `role="alert"`                                            | Unchanged                                                        |
| Not found                 | The message with "Go to products"                                                       | Unchanged                                                        |
| Categories loading        | "Loading categories…" in the field. Everything else works                               | Unchanged                                                        |
| Categories failed         | A hint under the field, and "Try again". An edited product keeps its category           | Unchanged. After "Try again", the Category field                 |
| List, waiting             | The change is in the list. "Edit" and "Delete" of that product are blocked              | Unchanged                                                        |
| List, product updated     | The success toast                                                                       | Unchanged                                                        |
| List, product not updated | The list as it was, and the error toast with "Try again", which stays until it's closed | Unchanged                                                        |
| After adding an image     | A new empty row                                                                         | Its address field                                                |
| After removing an image   | The rows below move up. The last row is never removed, only emptied ‡                   | The address field that took its place, or else the one before it |

## Behavior

- **Checking:** on submit, then live for each field. Spaces at the ends don't count. A blank extra image row is an error, not
  ignored: the message says what to do, and ✕ removes it. ‡
- **The preview** in an image row follows the field after a 300 ms pause, and only for a full address. Otherwise each typed letter
  would ask a half-typed server for a picture. ‡
- **Saving** follows ADR 00007: the change is recorded, the list opens at once, and the toast waits for the answer. The list replaces
  the form in the browser history, so Back doesn't open the form again. ‡
- **One save per form.** A second press or Enter does nothing. If the product is still being saved from before, the button says
  "Saving…" until that's done. ‡
- **Created products** (negative ids) are edited without a request.
- **The session expires during a save:** the login page shows its own message and no toast shows. After signing in, the form opens
  with the typed values. Without this, the user would land on the list, because the app had already gone there. ‡
- **Room for a toast that stays:** while a toast with a button is open, the page has room at its end, as high as the open
  toasts plus their distance from the edge, so the last controls can be scrolled clear of them. It goes when they close. ‡
- **Signing out** closes the toasts, so nobody can reopen the form of someone who left. ‡
- **The form is filled once.** A background refetch doesn't change it. If that refetch fails, the form stays.
- **A category that isn't in the list,** or whose name isn't loaded, is shown by its code and can be kept.
- **An id that isn't a whole number** is "not found", without a request.

## Decisions

The questions that the skill would have asked, each with the options and the choice.

| Question                                | Options                                         | Choice and reason                                                                                                                        |
| --------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Where is the way back kept?             | History state / query parameter / store         | **History state.** ADR 00016, proposed                                                                                                   |
| Warn about unsaved changes?             | No / a dialog in the app / also on refresh      | **No.** The form is short, and a warning must let our own redirects pass: a save, "Try again", an expired session. It can be added later |
| How long does an error toast stay?      | 4 seconds / 10 seconds / until closed           | **Until closed,** if it has a button. The typed values hang on it, and not everyone can reach a button in 4 seconds                      |
| Where does a save lead?                 | Replace the form / add a history step / go back | **Replace.** Back never opens an old form. "Go back" would keep the scroll position, but goes to the wrong page after "Try again"        |
| The line "#16 · Apple · groceries"      | Keep / name only / leave out                    | **Leave out.** The fields right below say the same, and the id of a created product is -1                                                |
| The last image row                      | Can be removed / is emptied                     | **Is emptied.** "At least one image" is then always a message on a field                                                                 |
| Blank extra image rows                  | Ignore / message                                | **Message.** The same rule for every row                                                                                                 |
| The wording of errors                   | "Title is required" / "Enter a title."          | **"Enter a title."** The login form's style, with a full stop                                                                            |
| A save without changes                  | Skip it / save it                               | **Save it.** The button does what it says, and the toast confirms it. The product is then marked "Edited"                                |
| Categories fail on the new product page | "Try again" / also a text field for the code    | **"Try again".** Nobody knows the codes                                                                                                  |

## Component changes

| Component                            | Change                                                                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `Toast`                              | An optional action button under the text. With one, the toast stays until it's closed, and the page has room for it at its end |
| `Input`                              | Code only: text that doesn't fit ends in "…", as `Select` does                                                                 |
| `ImageUrlRow`                        | Can be focused and is required. The preview waits for a full address. In Figma: empty and invalid rows                         |
| `ProductTable`, `ProductCard`        | "Edit" and "Delete" are blocked while the product is being saved                                                               |
| `ProductActions`                     | New, code only: the two buttons that the table and the card share. Not a component of its own in Figma                         |
| `PageHeader`                         | Fixed: the back link's tap area no longer moves the title                                                                      |
| `ProductForm`, `ProductFormSkeleton` | New, in `features/products`                                                                                                    |
| `ProductLoader`                      | New, in `features/products`: the product, or the loading, not loaded or not found state. No look of its own                    |
| `RouterLink`                         | Adds the page it's on to the history state (ADR 00016)                                                                         |

`ProductForm` and `ProductLoader` get everything through props, so their stories need no requests.

## The Figma page

"Product form (draft)", after "Products (draft)": introduction, an unedited copy of
[node 5:2](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=5-2), changes since the sketch, main decisions, and the
screens: the 12 states above at 1280 and 390 px, and the form at 768 px.

**Changed since the sketch:** "Sign out" and "Emily", readable category names, no "#16 · Apple · groceries", the wording of the
errors, "Price ($)", "Add image", the hint also on phones, "Try again" in the error toast, the whole form is sent and not only
the changed fields, edits of created products stay local, and the states the sketch doesn't have.

## Approaches

- **A form that only gets and gives values, with thin routes (chosen).** Every state can be seen and tested without requests.
- **A form that loads and saves by itself.** Fewer props, but its stories need a fake API, and it would have to know the router.
- **Two separate forms.** Simple to read, but every field and rule would exist twice.
