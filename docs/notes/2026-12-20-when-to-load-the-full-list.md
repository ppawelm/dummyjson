# When to load the full list: ideas and their consequences

Notes from 2026-12-20. They record what was considered, what was tried, and why the app still loads the full list when
a product form opens.

## Why the full list is loaded early

DummyJSON doesn't save changes. After the first create, edit or delete, the list can't use server pages any more: their
rows and total would be wrong. It loads every product (`/auth/products?limit=0`) and filters, sorts and pages in the
browser ([ADR 00007](../../.ADL/00007-data-layer.md)).

After a save, the form opens the list at once. If the full list isn't there yet, the list shows its skeleton until it
arrives. So the full list is loaded in the background beforehand:

- The new product and edit product forms load it when they open (`useCreateProduct`, `useUpdateProduct`).
- The delete dialog loads it when it opens (`useDeleteProduct().prefetch`).

Measured for ADR 00007: the full list is 46 KB compressed and took 0.65 s. A list loaded in the last 10 seconds is
reused. A failed load is ignored, because the list loads it again when it needs it.

The cost: someone who opens a form and leaves without saving has loaded the list for nothing.

## Ideas

### 1. Load when the form opens (what the app does)

- The list has the most time to load, so it's usually ready after a save.
- One request that may be wasted.
- An expired login shows up as soon as the form opens, before anything is typed.

### 2. Load when the pointer is over the save button

- Usually too late: 0.65 s is more than the time between reaching the button and clicking it.
- Phones have no hover, and Enter in a field saves without touching the button. Both would need another trigger.

Not built.

### 3. Load at the first change in a field

- No request for someone who only opens the form and leaves. Someone who types and then leaves still causes one.
- Almost as much time to load as idea 1 on a new product, less on a quick edit.

Not built.

### 4. Load the first time the form is valid

The rule:

| Situation                             | The full list starts loading                      |
| ------------------------------------- | ------------------------------------------------- |
| New product                           | The first time every field is valid               |
| Edit product                          | After the first change that leaves the form valid |
| A form reopened with what was typed   | When it opens                                     |
| Edit product saved without any change | After the save, when the list opens               |

How: the form ran the Zod schema on its values after each change, silently, and called `onReadyToSave` once. It didn't
use React Hook Form's `isValid`, which would go on checking after every change. Error messages still showed only after
the save button was pressed.

Built in `534972f`, with tests, and reverted. What it showed:

- **It worked as intended.** No request on opening, one request at the right moment, no field marked invalid early.
  Removing an image or changing only the category counted as a change.
- **The skeleton shows more often after a save**, because loading starts later.
- **It loses typed values when the login has expired.** This is why it was reverted. The list request now went out
  while the user was typing. Its 401 signed the user out at once, and the login page led back to an empty new product
  form, or to the original product on the edit form. With idea 1, the user presses save, the save gets the 401, and
  the form comes back with what was typed after signing in. Logins last 60 minutes, so a tab left open is enough.
- Possible fixes, none chosen:
    - Don't sign the user out on a 401 from this background request, and let the save's own 401 do it. Small, but it
      needs a note in [ADR 00008](../../.ADL/00008-auth-and-token-storage.md), which says that a 401 from any request
      signs the user out.
    - Keep the typed values whenever the login expires on a form. Larger: half-typed values, such as an invalid price,
      need a new way to be stored.
    - Accept the loss, and say so in the README.

Decision: keep idea 1. The behavior doesn't change.

### 5. Request fewer fields

`select` with the 7 fields the list uses makes the full list 17.7 KB instead of 46 KB, in 0.49 s. It makes every idea
above cheaper. [ADR 00005](../../.ADL/00005-api-client.md) left `select` out of the API client. Not built.

## Showing the skeleton while switching to the full list

The question: after the first change, can the list show its skeleton until the full list arrives, instead of the old
rows?

What it does today, checked with the full list held back:

| Switch to the full list after | Until the full list arrives                                   |
| ----------------------------- | ------------------------------------------------------------- |
| Create or edit                | The skeleton                                                  |
| Delete, from the list         | The old page without the deleted row, and "Loading products…" |
| Setting a price range         | The old rows, and "Loading products…"                         |

A skeleton for the last two is one more condition in `placeholderData` in `products-query.ts`: no placeholder when the
full list is requested and the previous response is a server page. Two tests that describe today's behavior would
change.

Not built. After a delete, only one row should disappear, not the whole table. And a price range then behaves like
changing the page, the sorting or the category, which also keep the old rows while the next ones load.

## Seen along the way

On the dev server, a save can send two full-list requests. React's StrictMode mounts the list twice, and TanStack
Query cancels a request that's still running when its last user goes away, then sends it again. A production build
sends one. It isn't caused by any of the ideas above.
