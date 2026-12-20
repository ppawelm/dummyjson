# Product Form Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build one product form for `/products/new` and `/products/:id/edit`, from its Figma design to the finished pages.

**Architecture:** `ProductForm` gets values and gives values back, `ProductLoader` shows a product or why there is none, and two thin
routes connect them to the hooks. `useProductFormNavigation` in `src/app` keeps the way back and the typed values in the history
entry's state (ADR 00016, proposed).

**Tech Stack:** Figma Plugin API through `use_figma`, React 19, TypeScript, Tailwind CSS 4, Base UI, React Hook Form with Zod,
React Router 8, TanStack Query, Zustand, Vitest with Testing Library, Storybook 11.

**Spec:** `docs/superpowers/specs/2026-12-20-product-form-design.md`

## Global Constraints

- Copy all text from the spec's "Text" table exactly, including `…`, `’`-free straight quotes and full stops.
- Work on the branch `feature/product-form`. Never push, merge, or touch another branch.
- npm only, no new packages. Temporary files stay on E:, screenshots go in `.playwright-mcp/` with names starting `form-`.
- Figma file key `RzpYL4s3ZIFirMr1mCqTjc`, sessionId `ff959083-e0f9-4206-9196-abf9c98020e1`. Never edit the pages "Sketches (draft)" (`0:1`)
  or "Architecture (draft)" (`16:2`). Bind colors, spacing, corners and text styles to the existing variables and `Draft/…` styles.
- Never change an accepted ADR. ADR 00016 stays `proposed`.
- Never send a request to the real DummyJSON. Never sign in with, or type, `emilyspass` in the browser. Set
  `catalog.accessToken` and `catalog.userName` in `sessionStorage` after faking every request to dummyjson.com.
- The servers on ports 5173 and 6006 belong to the user. Reuse them, and never stop or restart them.
- Test first. Run `npx tsc -b` before each commit. Never skip the pre-commit hook.
- Follow the import rules in `eslint.boundaries.js`. Comments say why, in simple English, at most 120 characters wide.
- Read `.claude/skills/build-page/pitfalls.md` first.

## Review Focus

1. The category `<select>` of an edited product, when the categories arrive after the form, fail, or don't contain the product's
   category: the value must not be lost (Task 6).
2. A save that fails after the list is on screen: "Try again" opens the form with exactly what was typed, and a save from there works (Task 7).
3. An expired session during a save, with the list's own request answered 401 first: the login page, no toast, and then the form
   with the typed values (Task 7).
4. A background refetch, or its failure, while someone types in the form: nothing typed changes (Task 7).
5. Removing image rows from the middle: each row keeps its own text, error and number (Task 6).

---

## Stage 2: Figma

### Task 1: Parts

**Figma:** Feedback `76:449`, Forms `76:447`, Product parts `76:453`

- [ ] **Step 1:** Save the version "Before the product form page". Screenshot the sets named below.
- [ ] **Step 2:** `Toast` (`74:245`): add a variant property `Action=No | Yes`. The existing two become `Action=No`. Add `Kind=Error, Action=Yes`: an
      outline `Button` (desktop size) "Try again" under the description, 12 px below it and aligned with the text. Its texts are those of
      "Product not updated" in the spec. Extend the note: a toast with a button stays until it's closed.
- [ ] **Step 3:** `Image URL row` (`71:367`): add `State=Filled | Empty | Invalid` for both sizes. The existing two become `Filled`. `Empty` has the
      placeholder "https://". `Invalid` uses `Input` `Invalid filled` with "apple.webp" and the message from the spec below the field, in the
      same style as `Field` `Invalid`. The preview and ✕ stay level with the field.
- [ ] **Step 4:** In the examples under `Field`, use the new texts: "Price ($)", "Enter a price.", "Choose a category.". Search all component pages for
      other texts that the spec changes ("Price is required", "Pick a category", the toast texts) and correct them.
- [ ] **Step 5:** Product parts: add "Block / Product form" with the component set `Product form`, `Size=Desktop` (1232 px wide) and `Size=Phone` (358 px),
      `State=Empty | Filled | Errors | Saving | Categories loading | Categories failed`, from instances of `Field`, `Image URL row` and `Button`.
      Layout from the spec's "The page". Contents:

    | State              | Title        | Price     | Category                                                             | Description                  | Images                            | Buttons                |
    | ------------------ | ------------ | --------- | -------------------------------------------------------------------- | ---------------------------- | --------------------------------- | ---------------------- |
    | Empty              |              | `0.00`¹   | Choose a category¹                                                   |                              | one empty row                     | Create product, Cancel |
    | Filled             | Apple        | 1.99      | Groceries                                                            | the fixture's text for Apple | Apple's addresses (1 row or more) | Save changes, Cancel   |
    | Errors             | empty: error | -3: error | empty: error                                                         | Homemade, with walnuts.      | one row, `apple.webp`: error      | Create product, Cancel |
    | Saving             | like Filled  |           |                                                                      |                              |                                   | Saving… (pending)      |
    | Categories loading | like Empty   |           | Loading categories…¹                                                 |                              |                                   |                        |
    | Categories failed  | like Empty   |           | Choose a category¹, with the hint and "Try again" as in `Filter bar` |                              |                                   |                        |

    ¹ as a placeholder. In `Errors`, the Title field is `Invalid focus`.

- [ ] **Step 6:** Add the component set `Product form skeleton`, both sizes: grey blocks for the labels and fields in the form's layout, in `Skeleton`'s color.
- [ ] **Step 7:** Add "Block / Product loader": instances of the loading state ("Loading product…" above the skeleton), `Empty state` "Could not load the
      product" and `Empty state` "Product not found", both in the bordered box of `Product list` `Load error`. Add "Block / Product form toasts": the four
      toasts with the spec's texts.
- [ ] **Step 8:** `Product card`: add a state in which the product is being saved: both buttons `Disabled`. Under `Product table`, add one example
      of a row with both buttons `Disabled`. Say why in both notes.
- [ ] **Step 9:** Check by script that everything except layout frames is an instance, that no text is cut off, and that new variants keep the component
      properties their neighbors have. Screenshot the three pages.

### Task 2: The page "Product form (draft)"

**Figma:** a new page after "Products (draft)" (`209:2`)

- [ ] **Step 1:** Same sections and styles as "Products (draft)": Introduction, Sketch (an unedited clone of `5:2`), Changed since the sketch, Main
      decisions, Screens. Write it for someone who hasn't seen the repo, from the spec.
- [ ] **Step 2:** Build the screens `Product form / <State> / Desktop` (1280 px) and `/ Phone` (390 px): New product, Errors, Saving, Edit product, Loading, Not
      loaded, Not found, Categories loading, Categories failed, List waiting, List updated, List not updated. Each has `App header` and `Page header` with the
      back link. Padding 24 px, 16 px on phones. At least 800 px tall, 844 px on phones. `Saving` uses the edit page.
    - The three list screens are the products page with "Filters active" (groceries, up to $5, sorted by price, as in `209:2038`), where Apple was
      changed. Waiting: Apple has the "Edited" badge and blocked buttons. Updated: Apple "Edited", and the success toast. Not updated: no badge,
      and the error toast with "Try again". Toasts sit as on the products page.
- [ ] **Step 3:** Add `Product form / Edit product / Tablet` at 768 px.
- [ ] **Step 4:** Next to each row: the state's name, and its focus and screen reader behavior from the spec.
- [ ] **Step 5:** Correct notes on other Figma pages that this stage made wrong, such as "not used yet" or "the form comes later". Check that `5:2` is
      unchanged, and that there are no overlaps, cut-off texts or detached instances.

**Review of the stage:** one reviewer checks Tasks 1 and 2 together.

---

## Stage 3: Shared components in code

### Task 3: Toast with a button

**Files:** `src/components/ui/toast/toast.tsx`, `toast.stories.tsx`, a new `toast.test.tsx`, `src/app/log-out.ts`, `log-out.test.ts`

**Interfaces** (produces):

```ts
type ToastMessage = { title: string; description?: string };
type ToastAction = { label: string; onClick: () => void };
toast.error(message: ToastMessage & { action?: ToastAction }): string;
toast.closeAll(): void;
```

- [ ] **Step 1:** Failing tests: the button shows its label; pressing it closes the toast and calls `onClick` once; a toast with an action is still there
      after 60 seconds (fake timers), and one without is gone after 4; `toast.closeAll()` closes both; `logOut()` closes an open toast.
- [ ] **Step 2:** Implement with Base UI's `Toast.Action` rendering our outline `Button`, and `timeout: 0` when there is an action. `logOut` calls
      `toast.closeAll()`: a toast must not let the next person reopen someone's form.
- [ ] **Step 3:** Story `ErrorWithAction`, compared with Figma. Commit: `feat: let an error toast offer an action`

### Task 4: Image row

**Files:** `src/components/ui/image-url-row/image-url-row.tsx`, its stories and test

**Interfaces** (produces): the props of today, plus `ref?: Ref<HTMLInputElement>` and `onBlur?: () => void`, both for the address field.

- [ ] **Step 1:** Failing tests: `ref` is the address field; the field has `aria-required`; the message is tied to the field with `aria-describedby`; typing
      `https://cdn.example/a.webp` one letter at a time shows no `img` until 300 ms after the last letter; `apple.webp` never shows an `img`; a row
      that starts with a full address shows it at once.
- [ ] **Step 2:** Implement. The preview is only for `^https?:\/\/[^/\s]`, and follows the field after 300 ms.
- [ ] **Step 3:** Change the `Invalid` story's message to the spec's, compare the three stories with Figma. Commit:
      `feat: make the image row ready for a form`

### Task 5: The list during a save, and where links come from

**Files:** `src/features/products/model/product.ts`, `hooks/use-products.ts`, `components/product-table`, `components/product-card`, their stories and
tests, `src/app/router-link.tsx` and its test, `docs` comments

**Interfaces** (produces): `ProductRow` gets `saving?: true`. `RouterLink` passes `state={{ from: pathname + search }}` of the page the link is on.

- [ ] **Step 1:** Failing tests: `useProducts` marks only the row whose write is running, also in a server page, and stops when it settles; a saving row and
      card have "Edit" and "Delete" with `aria-disabled`, and pressing them neither navigates nor calls `onDelete`; a link in the app puts the current
      path and query in the history state.
- [ ] **Step 2:** Implement. "Edit" of a saving product is a `Button` with `aria-disabled`, because a link can't be disabled.
- [ ] **Step 3:** Stories for a saving row and card, compared with Figma. Two commits: `feat: block Edit and Delete while a product is being saved` and
      `feat: tell a page which page its link was on`

---

## Stage 4: The page

### Task 6: The form

**Files:** create in `src/features/products/components/`: `product-form/product-form.tsx`, `product-form-schema.ts`, `product-form-skeleton.tsx`,
`product-loader/product-loader.tsx`, with stories and tests. Create `src/features/products/model/price.ts` with `parsePrice`, moved out of `filters.ts`.

**Interfaces** (produces):

```ts
type ProductFormProps = {
    /** What the fields start with. Later changes are ignored. Left out: an empty form. */
    initialValues?: ProductValues;
    categories: { slug: string; name: string }[];
    categoriesPending?: boolean;
    categoriesFailed?: boolean;
    onRetryCategories?: () => void;
    submitLabel: string; // "Create product"
    savingLabel: string; // "Creating…"
    /** The product is still being saved from before, so it can't be saved now. */
    saving?: boolean;
    /** Called at most once, with checked values. */
    onSubmit: (values: ProductValues) => void;
    cancelHref: string;
};
type ProductLoaderProps = {
    result: ProductResult;
    productsHref: string;
    children: (product: Product) => ReactNode;
};
```

- [ ] **Step 1:** Failing tests for the schema: each message of the spec; spaces at the ends are cut off; `-3`, `0`, `1.999`, `1e3`, `1,99`, `.5`, `5.` and
      an empty price; `https:example.com` and `https://` are refused; **every product in `src/testing/fixtures/products.json` passes unchanged and comes
      back equal.**
- [ ] **Step 2:** Failing tests for the form: an empty submit shows four messages tied to their fields, focuses Title and doesn't call `onSubmit`; the first
      wrong field gets focus also when it's the category or an image; a message goes away as soon as its field is right; a double submit in one
      tick calls `onSubmit` once, and the button then says the saving label with `aria-disabled`; with `saving`, Enter does nothing; "Add image" focuses the
      new field; removing a middle row keeps the others' texts and renumbers them; removing the only row empties it and focuses it; the category survives
      when the names arrive later, fail, or don't contain it; "Try again" focuses Category and calls `onRetryCategories`; new `initialValues` don't
      change the fields; the image rows are a group named "Images" with the hint as its description.
- [ ] **Step 3:** Failing tests for the loader: product first, also when `error` or `notFound` is set; loading; not loaded with "Try again", which focuses the status
      line and calls `refetch`; not found with a link to `productsHref`.
- [ ] **Step 4:** Implement with React Hook Form and the Zod resolver, as in `login-form.tsx`. The status line of the loader is always in the page.
- [ ] **Step 5:** A story for each state, named as in Figma, with play functions that check the exact text. Compare with Figma at 390 and 1280 px. Commits:
      `feat: add the product form` and `feat: show a product's loading, error and not found states`

### Task 7: The routes

**Files:** `src/app/routes/new-product.tsx`, `edit-product.tsx`, `login.tsx`, new tests `new-product.test.tsx` and `edit-product.test.tsx`,
`products.test.tsx`; create `src/app/use-product-form-navigation.ts` and its test; modify `src/features/products/api/write.ts`,
`components/delete-product/delete-product.tsx`; create `src/features/products/components/product-form/product-form-toasts.ts`

**Interfaces** (produces):

```ts
/** New in WriteCallbacks: the session ended before this write was answered. `onError` isn't called for a 401 any more. */
onSessionExpired?: (variables: V) => void;

useProductFormNavigation(): {
    /** The list to return to, or `/`. Only the list's own path is accepted. */
    listHref: string;
    /** What was typed before a save that failed. */
    restoredValues?: ProductValues;
    goToList(): void; // replaces the form in the history
    reopen(path: string, values: ProductValues): void;
    signInAgain(path: string, values: ProductValues): void; // login page with the form as its return path, replaces
};
```

- [ ] **Step 1:** Failing tests, with `renderApp` and the fake DummyJSON, for creating and for editing: the save shows in the list before the answer; the toasts'
      exact texts; Back after a save doesn't open the form; "Back to products", Cancel and a save lead to the list with its filters, sorting and page;
      without state they lead to `/`; a `from` that isn't the list is ignored; a failed save restores the list, and "Try again" opens the form with
      the typed values, from which a save works; a created product is edited without a request; `abc`, `-1` after a refresh and a deleted product are "not
      found" without a request; a load error with "Try again"; a background refetch, and one that fails, leave the typed text alone; a 401 during a save, and
      one where the list's request gets its 401 first: the login page with its message, no toast, and after signing in the form with the typed values;
      two presses send one `POST`.
- [ ] **Step 2:** Rewrite the required integration test in `products.test.tsx`: open Lemon's "Edit" from the filtered list, save 50 as the price through the form, and
      check the list before and after the refetch as today. Its comment says what it does now.
- [ ] **Step 3:** Implement. The form's `key` is `location.key`, so "Try again" from another form starts a new one. `login.tsx` passes its `location.state` on.
- [ ] **Step 4:** `npm test`, `npm run build`: both routes have their own chunk. Commits: `feat: return to the form after an expired session`, `feat: create a
product with the form`, `feat: edit a product with the form`, `test: edit the product of the required test through the form`

### Task 8: Checks and docs

- [ ] **Step 1:** In the running app with faked responses: screenshot the 12 states at 390 and 1280 px and the form at 768 px, and compare each with Figma.
- [ ] **Step 2:** 320, 390, 767, 768 and 1280 px, and a window 400 px high: nothing scrolls sideways, and everything can be reached.
- [ ] **Step 3:** Keyboard only: tab order, Enter, adding and removing images, the toast's button, and focus in every state of the spec.
- [ ] **Step 4:** axe on every state.
- [ ] **Step 5:** A slow API and a slow list chunk: the saving state, a second press. A page file that fails to load. Refresh, Back and Forward.
- [ ] **Step 6:** Every product in the fixtures can be opened and saved with only its title changed (by test, and three by hand).
- [ ] **Step 7:** `README.md`: a "Product form" section, and whatever became false. `CLAUDE.md`: the Figma list and the Status paragraph only.
- [ ] **Step 8:** `npx tsc -b`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`. Commit: `docs: describe the product form`

**Final review:** one reviewer reads all the code, follows the whole flow in the browser and decides on every finding in the ledger. One pass of
fixes, then a check of that pass.
