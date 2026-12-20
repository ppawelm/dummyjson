# Product Details Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `/products/:id`, from its Figma design to the finished page: one product with its images, facts, "Edit product" and "Delete".

**Architecture:** `useProductDetails` combines the session's local changes with the facts from `GET /auth/products/:id`. `ProductDetails` gets
everything through props, `ProductLoader` covers loading, errors and not found, and a thin route connects them. One hook in `src/app` knows
the list's address, for this page, the form and every link.

**Tech Stack:** Figma Plugin API through `use_figma`, React 19, TypeScript, Tailwind CSS 4, React Router 8, TanStack Query, Zustand, Zod, Vitest
with Testing Library, Storybook 11.

**Spec:** `docs/superpowers/specs/2026-12-20-product-details-page-design.md`

## Global Constraints

- Copy all text from the spec's "Text" table exactly, including `…` and full stops.
- Work on `main`. Never push. npm only, no new packages.
- Temporary files stay on E:. Screenshots go in `.playwright-mcp/` with names starting `details-`.
- Figma file key `RzpYL4s3ZIFirMr1mCqTjc`. Never edit the pages "Sketches (draft)" (`0:1`) or "Architecture (draft)" (`16:2`). Bind colors,
  spacing, corners and text styles to the existing variables and `Draft/…` styles.
- In ADRs, only the dated note in ADR 00016 (Task 6) may change. `CLAUDE.md` changes only after the user says yes.
- Never send a request to the real DummyJSON. Never type `emilyspass` in the browser. Fake every request to dummyjson.com, then set
  `catalog.accessToken` and `catalog.userName` in `sessionStorage`.
- The servers on ports 5173 and 6006 belong to the user. Reuse them, and never stop or restart them.
- Test first. Run `npx tsc -b` before each commit. Never skip the pre-commit hook.
- Follow the import rules in `eslint.boundaries.js`. Comments say why, in simple English, at most 120 characters wide.
- Read `.claude/skills/build-page/pitfalls.md` first.

## Review Focus

1. A failed edit is undone while this page is open: the old values show, the badge goes, and nothing crashes (Task 4).
2. A fact is `null`, missing or of another type: only its row is missing (Task 4).
3. The facts of an edited product fail, also with a 404: the product stays, and it never says "Product not found" (Task 4).
4. "Delete" on a page opened from its address, with the list's code still loading: the product stays, and a second press does nothing (Task 6).
5. A long title without spaces, six images, or images that don't load, at 320 px: nothing scrolls sideways (Tasks 3 and 5, measured in Task 7).

---

## Stage 2: Figma

### Task 1: Parts

**Figma:** Basics `70:2`, Page parts `76:451`, Product parts `76:453`

- [ ] **Step 1:** Commit the spec and this plan: `docs: design and plan the product details page`. Save the Figma version "Before the product details page".
      Screenshot `Thumbnail`, `Page header`, `Image gallery` (`75:617`), `Details row` (`75:632`) and the block "Product loader".
- [ ] **Step 2:** `Thumbnail`: in `Large`, the placeholder icon is 40 px. Its note: it fills its parent's width, and 240 px is only an example.
- [ ] **Step 3:** `Page header`: a boolean property `Badge`, off by default, that shows a `Product status badge` 8 px to the right of the title. Existing
      instances look the same as in the screenshots.
- [ ] **Step 4:** `Image gallery`: becomes a set with `Size=Desktop` (480 px) and `Size=Phone` (358 px), keeping `75:617` as one of them. Note: as wide as its
      parent, up to 480 px, and the small images wrap.
- [ ] **Step 5:** "Block / Product details" with the set `Product details`, `Size=Desktop` (1232 px wide) and `Size=Phone` (358 px),
      `State=Default | Edited | New | Details loading | Details failed | Being saved`, from instances. Layout and texts from the spec's "The page".
      Values:

    | State           | Product                                                                                                                                                                     |
    | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
    | Default         | Chanel Coco Noir Eau De: Fragrances, $129.99, 3 images, 4.26 / 5, 58 left, Ships overnight, 3 year warranty, No return policy, and its description from the fixtures        |
    | Edited          | Apple: Groceries, $1.99, 1 image, 4.19 / 5, 8 left, Ships in 2 weeks, 3 year warranty, 90 days return policy. Description: "Fresh and crisp apples, now from a local farm." |
    | New             | Banana Bread: Groceries, $1.25, 1 image, "Homemade, with walnuts.", the note, no "Details"                                                                                  |
    | Details loading | Like Edited, with "Loading details…" and five grey rows                                                                                                                     |
    | Details failed  | Like Edited, with "Could not load the details." and the link button "Try again"                                                                                             |
    | Being saved     | Like Edited, with both buttons `Disabled`                                                                                                                                   |

- [ ] **Step 6:** The set `Product details skeleton`, both sizes: grey blocks in `Skeleton`'s color for the image, category, price, description, five rows.
- [ ] **Step 7:** "Product loader": its note says that the page gives it the skeleton, and the loading figure shows this page's skeleton too. Search every page
      for notes that this task made wrong, and correct them.
- [ ] **Step 8:** Check by script: everything except layout frames is an instance, no text is cut off, no set is cut off by its frame. Screenshot the pages.

### Task 2: The page "Product details (draft)"

**Figma:** a new page after "Product form (draft)" (`259:2`), with the same sections and styles

- [ ] **Step 1:** Introduction, Sketch (an unedited clone of `35:2`), Changed since the sketch, Main decisions: from the spec's "The Figma page", for a
      reader who hasn't seen the repo.
- [ ] **Step 2:** The screens `Product details / <State> / Desktop` (1280 px) and `/ Phone` (390 px): Product, Edited, New, Loading, Not loaded, Not found, Details
      loading, Details failed, Being saved, Delete asked. Each has `App header` and `Page header` with the back link. Padding 24 px, 16 px on phones. At
      least 800 px tall, 844 px on phones. "Delete asked" lies over "Product", with the dialog "Delete Chanel Coco Noir Eau De?".
- [ ] **Step 3:** `Product details / Product / Tablet` at 768 px, with the image 348 px wide.
- [ ] **Step 4:** Next to each row: the state's name, and its focus and screen reader behavior from the spec.
- [ ] **Step 5:** Check that `35:2` is unchanged, and that there are no overlaps, cut-off texts or detached instances.

**Review of the stage:** one reviewer checks Tasks 1 and 2 together.

---

## Stage 3: Shared components in code

### Task 3: Image size, and a badge beside the title

**Files:** `src/components/ui/thumbnail/thumbnail.tsx` and its stories, `src/features/products/components/image-gallery/image-gallery.tsx`, its stories and
a new `image-gallery.test.tsx`; `src/components/layouts/page-header/page-header.tsx`, its stories and test

**Interfaces** (produces): `PageHeader` gets `badge?: ReactNode`. `Thumbnail` `size="large"` is `w-full aspect-square`. `ImageGallery` keeps its props.

- [ ] **Step 1:** Gallery tests for today's behavior: pressing "Show image 2" names the large image "Apple, image 2 of 3" and sets `aria-pressed`; one image shows no
      buttons; when `images` gets shorter than the selected one, the first image shows.
- [ ] **Step 2:** Change `Thumbnail` and `ImageGallery` (`w-full max-w-120`). Stories: `SixImages`, and `BrokenImage`. Measure in the browser, inside parents of
      288, 348 and 600 px: 288, 348 and 480 px wide, and square. Compare with Figma. Commit: `feat: let the image gallery fill its column`
- [ ] **Step 3:** Failing test: `badge` shows next to the title, and the `h1`'s name is only the title. Implement it, with the badge wrapping below a title that
      fills the line.
- [ ] **Step 4:** Stories `WithBadge` and `LongTitleWithBadge` (80 letters without a space, 320 px). The existing stories look as before. Commit:
      `feat: let a page header show a badge`

---

## Stage 4: The page

### Task 4: The data

**Files:** `src/lib/api-client/products/schemas.ts`, `api.ts`, `api.test.ts`; `src/features/products/api/product-query.ts`; create
`model/product-facts.ts`, `model/product-id.ts`, `hooks/use-product-details.ts`, each with a test; modify `hooks/use-product.ts`, `hooks/use-categories.ts`,
`src/app/routes/edit-product.tsx`, `src/app/routes/products.tsx`; create `src/testing/fixtures/products-with-facts.ts`

**Interfaces** (produces):

```ts
// testing/fixtures/products-with-facts.ts, for `createFakeDummyJson(productsWithFacts)`. `products.json` has no facts.
/** Every product of `products.json` with the same five facts, Apple's: 4.19, 8, and the three texts of the spec. */
const productsWithFacts: (Product & ProductFacts)[];

// model/product-facts.ts
type ProductFacts = {
    rating?: number;
    stock?: number;
    shippingInformation?: string;
    warrantyInformation?: string;
    returnPolicy?: string;
};
/** In the spec's order, without missing facts. */
function factRows(facts: ProductFacts): { label: string; value: string }[];

// model/product-id.ts, moved from edit-product.tsx
/** `NaN` for anything but a whole number, which `useProduct` takes as "not found". */
function toProductId(text?: string): number;

// hooks/use-product.ts: ProductResult gets a type parameter
type ProductResult<P extends Product = Product> = {
    product?: P /* the rest as today */;
};

// hooks/use-product-details.ts
type ProductDetailsResult = ProductResult<ProductRow> & {
    /** Missing while they load, after a failure, and for a created product. */
    facts?: ProductFacts;
    factsPending: boolean;
    factsFailed: boolean;
};
function useProductDetails(id: number): ProductDetailsResult; // `refetch` also loads failed facts again

// hooks/use-categories.ts: new in its result
categoryName: (slug: string) => string; // the slug until the names are loaded
```

- [ ] **Step 1:** Failing tests for `getProduct`: it returns the five facts; a fact that is `null` or of another type is left out, and the product still comes back;
      the list and the writes don't change.
- [ ] **Step 2:** Failing tests for `factRows`: Apple gives `Rating 4.19 / 5`, `Stock 8 left`, `Shipping Ships in 2 weeks`, `Warranty 3 year warranty`,
      `Returns 90 days return policy`; stock 0 gives `Out of stock`; a rating of 0 keeps its row; empty text has no row; no facts give `[]`.
- [ ] **Step 3:** Failing tests for `useProductDetails`:
    - a server product: the product and its facts, with one `GET /auth/products/2`, and no `status`
    - an edited one: at once, with `status: 'edited'` and `factsPending`, then the facts after one request
    - an edited one whose facts are cached and fresh: no request
    - an edited one whose request fails, with 500 and with 404: `factsFailed`, the product stays, `notFound` is false, `error` is null; `refetch` loads the facts
    - a created one: `status: 'new'`, no request, `factsPending` and `factsFailed` false
    - deleted, `NaN`, and -1 without an entry: `notFound`, no request
    - `saving: true` while a write runs, and gone after it
    - an edit that is undone (`recordChange(id, null)`): the server's values, without `status`
- [ ] **Step 4:** Implement. The facts are an own schema, used only by `getProduct`. `useProduct`'s own tests don't change.
- [ ] **Step 5:** Use `toProductId` in `edit-product.tsx`, and `categoryName` in `products.tsx`. Commit: `feat: load a product's facts next to its local changes`

### Task 5: The components

**Files:** create in `src/features/products/components/product-details/`: `product-details.tsx`, `product-details-skeleton.tsx`, their stories, and
`product-details.test.tsx`; modify `product-loader/` (component, stories, test), `src/app/routes/edit-product.tsx`

**Interfaces** (consumes `ProductFacts`, `factRows` and `ProductResult` from Task 4; produces):

```ts
type ProductDetailsProps = {
    product: ProductRow;
    facts?: ProductFacts;
    factsPending?: boolean;
    factsFailed?: boolean;
    onRetryFacts: () => void;
    categoryName: string;
    onDelete: () => void;
};
type ProductLoaderProps<P extends Product> = {
    result: ProductResult<P>;
    productsHref: string;
    /** Shown while the product loads. */
    skeleton: ReactNode;
    children: (product: P) => ReactNode;
};
```

- [ ] **Step 1:** Failing tests for `ProductDetails`: category, price and description; the facts as a description list named "Details"; no description, no
      "Description" heading; no facts, no "Details"; the note only with `status: 'new'`; "Edit product" links to `/products/16/edit`; "Delete" calls
      `onDelete`; with `saving`, both have `aria-disabled`, can be focused, and do nothing.
- [ ] **Step 2:** Failing tests for the facts: while loading, "Loading details…" in a `status`; after a failure, the message and "Try again", which focuses the status
      line **before** it calls `onRetryFacts`; the product's own values show in both.
- [ ] **Step 3:** Implement. Edit is a `Button` with `aria-disabled` while saving, as in `product-actions.tsx`. The buttons swap on phones as in `product-form.tsx`.
- [ ] **Step 4:** `ProductLoader` takes `skeleton`. The edit route and the stories pass `<ProductFormSkeleton />`.
- [ ] **Step 5:** A story for each state, named as in Figma, with play functions that check the exact text, plus `LongTexts` at 320 px (a description and a fact without
      spaces). Compare with Figma at 390 and 1280 px. Two commits: `refactor: let the page choose the product loader's skeleton` and
      `feat: add the product details`

### Task 6: The way back, and the route

**Files:** create `src/app/use-list-href.ts` with a test; modify `src/app/router-link.tsx`, `use-product-form-navigation.ts` and their tests,
`src/features/products/components/delete-product/` (component and test), `src/app/routes/product-details.tsx`, `src/app/page-title.test.tsx`,
`.ADL/00016-product-form-navigation-state.md`; create `src/app/routes/product-details.test.tsx`

**Interfaces** (produces):

```ts
/** The list's own address on the list, with its query. Elsewhere, the one this history entry received, or `/`. */
function useListHref(): string;

// DeleteProduct: new, and `focusAfterDelete` becomes optional
/** Called once, when the delete is confirmed and before the request is answered. `onClose` still follows. */
onConfirm?: () => void;
```

- [ ] **Step 1:** Failing tests for `useListHref` and the link: list with filters → details → edit: "Back to products", Cancel and a save all lead to the filtered
      list; without state they lead to `/`; a `from` that isn't the list is ignored, with the cases of `use-product-form-navigation.test.tsx`.
- [ ] **Step 2:** Implement. `RouterLink` stores `{ from: useListHref() }`, and `useProductFormNavigation` uses the same hook. Add the dated note to ADR 00016: since the
      product details page, a link on any page but the list passes on the list's address that it received. Commit:
      `feat: keep the way back to the list across pages`
- [ ] **Step 3:** Failing tests for the route, with `openApp` and the fake DummyJSON:
    - from the filtered list to Eggs: title, tab "Eggs · Product Catalog", and the back link to that list
    - an edited product: its new title, "Edited", and the facts. Edit and save from here: the list, then Back shows this page with the new values
    - a created product: "New", the note, no request to `/auth/products/-1`
    - `abc`, `-1` after a refresh, and a deleted id: "Product not found" under "Product details", without a request
    - a load error, with "Try again"
    - a 401 while it loads: the login page, and this page again after signing in
- [ ] **Step 4:** Failing tests for deleting here: the confirmed delete opens the filtered list without the product before the answer, then the toast; Back doesn't open
      this page; a failed delete puts the row back, with the error toast; Cancel returns focus to "Delete"; a created product sends no request; **with the list's
      `lazy` held back, the product and its facts stay, both buttons have `aria-disabled`, "Product not found" never shows, and one `DELETE` is sent after
      two presses.**
- [ ] **Step 5:** Implement the route: `key={id}`, the header inside the loader's reach so it can show the product's title and badge, and a copy of the last
      `ProductDetailsResult` in state from the confirmed delete on. It opens the list with `replace: true`. Update the tab's test for `/products/1`.
- [ ] **Step 6:** `npm test`, `npm run build`: the route keeps its own chunk. Commit: `feat: show a product's details`

### Task 7: Checks and docs

- [ ] **Step 1:** In the running app with faked responses: screenshot the 10 states at 390 and 1280 px and "Product" at 768 px, and compare each with Figma.
- [ ] **Step 2:** 320, 390, 767, 768 and 1280 px, and a window 400 px high: nothing scrolls sideways, and everything can be reached. Also with a long title without
      spaces, six images (product 167) and images that fail.
- [ ] **Step 3:** Keyboard only: tab order, the gallery with Enter and Space, the dialog, and focus in every state of the spec.
- [ ] **Step 4:** axe on every state.
- [ ] **Step 5:** A slow API and a slow list chunk after a delete. A page file that fails to load. Refresh, Back and Forward with filters.
- [ ] **Step 6:** `README.md`: a "Product details" section, and "The way back to the list". Search `src`, `docs` comments and Figma for text that became false. Draft the
      changes to `CLAUDE.md` (status, Figma list) for the user to approve.
- [ ] **Step 7:** `npx tsc -b`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`. Commit: `docs: describe the product details page`

**Final review:** one reviewer reads all the code, follows the whole flow in the browser and decides on every finding in the ledger. One pass of
fixes, then a check of that pass.
