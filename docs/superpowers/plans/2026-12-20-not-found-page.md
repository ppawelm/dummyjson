# 404 Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give unknown addresses a friendly page with the app's header, and every page its own tab title.

**Architecture:** The catch-all route moves inside `AppLayout`, and `requireLogin` moves to a group that holds only the
product pages. The page is the existing `EmptyState`. A small `PageTitle` component renders React's `<title>` in each route.

**Tech Stack:** Figma Plugin API through `use_figma`, React 19, React Router 8, TypeScript, Tailwind CSS 4, Vitest with Testing
Library.

**Spec:** `docs/superpowers/specs/2026-12-20-not-found-page-design.md`

## Global Constraints

- Copy all text from the spec's "Text" and "Tab titles" tables exactly, including " · Product Catalog".
- Don't change `EmptyState`, `AppHeader`, `ButtonLink` or their stories. No new packages.
- Figma file key: `RzpYL4s3ZIFirMr1mCqTjc`. Never edit the pages "Sketches (draft)" and "Architecture (draft)". Use linked
  instances and existing variables and `Draft/…` styles, with no raw values where a variable exists.
- Load `figma-use` and `figma-generate-design` before the first `use_figma` call that writes.
- `/nope` is the unknown address in tests and checks.
- Servers already run on ports 5173 and 6006. Reuse them and never stop them.
- In the browser, set `catalog.accessToken` and `catalog.userName` in `sessionStorage` and fake the API. Never type the demo
  password, because it blocks the browser.
- Commit on `main`. Don't push. The hook runs lint, the format check and the tests, so also run
  `npx tsc -b` and `npm run build` before each commit.

## Review Focus

1. A signed-out visitor opens a product page: they must still land on `/login`, for each of the four addresses (Task 2).
2. Someone signs out on the 404 page: they get the login page, and the token is gone (Task 2).
3. A signed-out visitor presses "Go to products", then signs in: they land on the list (Task 2).
4. A longer unknown address under a known one, such as `/products/1/nope`: it shows the 404 page (Task 2).
5. Moving between pages: the tab title changes each time, and never keeps the last page's title (Task 3).

---

## Stage 2: Figma

### Task 1: The page "Not found (draft)"

**Figma:** models "Login (draft)" `166:2` and "Product form (draft)" `259:2`; sketch `52:2`; `Empty state` `74:324` (desktop) and
`105:100` (phone); `App header` `74:364`, `74:378`, `74:383`, `74:392`.

- [ ] **Step 1:** Save a named version of the file, "Before the 404 page".
- [ ] **Step 2:** Create the page "Not found (draft)" after "Product form (draft)", with the same root, section and block frames,
      widths and text styles as `259:3`. Blocks, in order: Introduction, Sketch, Changed since the sketch, Main decisions,
      Screens.
- [ ] **Step 3:** Copy the sketch `52:2` unedited into the Sketch block.
- [ ] **Step 4:** Fill in the differences and decisions that the spec lists under "The Figma page", each with its reason.
- [ ] **Step 5:** Build two rows of screens. "Signed in" uses headers `74:364` and `74:383`; "Signed out" uses `74:378` and
      `74:392`. Each has a desktop (1280 × 800) and a phone (390 × 844) screen. The content frame has the same padding variables as
      `259:308` (desktop) and `259:317` (phone), and holds one `Empty state` instance, centered. Each row has the notes When,
      Focus and Screen readers. The Screen readers note also gives the tab title.
- [ ] **Step 6:** On "Components · Feedback (draft)", change note `74:290` to "When there is nothing to show. It says why and
      offers one way forward." Search all pages except the sketches and the architecture for other text that this page makes wrong.
- [ ] **Step 7:** Check with screenshots: nothing is cut off, all four `Empty state` copies are linked instances, and the original
      sketch is unchanged.

**Stop:** link to the page. The user approves it before Task 2.

## Stage 3: Shared components

Nothing changes in `components/ui` or `components/layouts`, so this stage has no tasks and no stop.

## Stage 4: The page

### Task 2: The 404 page inside `AppLayout`

**Files:**

- Modify: `src/app/router.tsx`, `src/app/app-layout.tsx`, `src/app/routes/not-found.tsx`, `src/app/root-layout.tsx` (comment, if
  it became wrong)
- Test: create `src/app/routes/not-found.test.tsx`; modify `src/app/auth-middleware.test.tsx`

**Interfaces:**

- Consumes: `AppHeader`'s optional `onLogOut`; `EmptyState` with `code`, `title`, `titleAs`, `description`, `action`;
  `getAccessToken()` from `@/lib/auth`; `openApp`, `signIn` and `renderApp` from `@/testing`.
- Produces: a route order where `*` is a child of `AppLayout`, next to a group `{ middleware: [requireLogin], children }`.

- [ ] **Step 1: Write the tests.** In `not-found.test.tsx`:

    | Test                                                                      | Asserts                                                                                                                               |
    | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
    | `an unknown address shows the 404 page` (`/nope`, `/products/1/nope`)     | `h1` "Page not found", "404", the exact text, link "Go to products" with `href="/"`, exactly one `main`, and the address is unchanged |
    | `signed in, the header shows the name and Sign out`                       | "Emily" and the button "Sign out"                                                                                                     |
    | `signed out, the header shows only the logo`                              | link "Product Catalog", and no button "Sign out"                                                                                      |
    | `Sign out on the 404 page opens the login page`                           | pathname `/login`, and `getAccessToken()` is `null`                                                                                   |
    | `Go to products leads a signed-out visitor through the login to the list` | after the click `/login`; after `signIn`, pathname `/` and the product table                                                          |

    In `auth-middleware.test.tsx`, add `test.each` over `/`, `/products/new`, `/products/1` and `/products/1/edit`: without a
    token, each ends at `/login` with the address in `from`.

- [ ] **Step 2:** Run `npx vitest run src/app/routes/not-found.test.tsx src/app/auth-middleware.test.tsx`. Expected: the 404
      tests fail, on the missing "404" or header. The `test.each` passes, because it guards what must not change.
- [ ] **Step 3: Implement.** In `AppLayout`, pass `onLogOut` only when `getAccessToken()` isn't `null`, and extend its doc comment
      to the 404 page.
- [ ] **Step 4:** Run the same tests. Expected: all pass. Then remove `requireLogin` for a moment and see the `test.each` fail.
- [ ] **Step 5:** Commit: `feat: show unknown addresses a friendly page with the app's header`

### Task 3: Tab titles

**Files:**

- Create: `src/app/page-title.tsx`
- Modify: the six files in `src/app/routes/`
- Test: create `src/app/page-title.test.tsx`

**Interfaces:**

- Produces: `PageTitle({ title }: { title: string })`, which renders `<title>` with the single string
  `` `${title} · Product Catalog` ``.

- [ ] **Step 1: Write the tests.** `test.each` over the six rows of the spec's "Tab titles" table, with the addresses `/nope`,
      `/login`, `/`, `/products/new`, `/products/1/edit` and `/products/1`: `document.title` becomes the full title. Add one test that
      goes from `/nope` through "Go to products" to the list, and then Back, and checks the title after each step. Add one that
      opens `/products/abc/edit` and expects "Edit product · Product Catalog".
- [ ] **Step 2:** Run `npx vitest run src/app/page-title.test.tsx`. Expected: FAIL, the title is empty.
- [ ] **Step 3:** Implement `PageTitle`, and render it first in each route's `Component`.
- [ ] **Step 4:** Run the same tests. Expected: PASS.
- [ ] **Step 5:** In the browser, check that `document.title` is right with the `<title>` in `index.html` present, on `/nope` and on
      `/login`. jsdom doesn't load `index.html`, so the tests can't show this.
- [ ] **Step 6:** Commit: `feat: give every page its own tab title`

### Task 4: Comparison, checks and docs

**Files:**

- Modify: `CLAUDE.md` (status and Figma list), `README.md` (only if something became false), `.ADL/00013-router-free-ui-links.md`
  (a dated note that the 404 page is now inside `AppLayout`)

- [ ] **Step 1:** Screenshot `/nope`, signed in and signed out, at 1280 and 390 px, and compare with the four Figma screens. Fix or
      name each difference. The font differs, which is expected.
- [ ] **Step 2:** At 320, 390, 767, 768 and 1280 px nothing scrolls sideways, and a 400 px high window still reaches the button.
- [ ] **Step 3:** With the keyboard only: the tab order is logo, "Sign out" when signed in, "Go to products". Each has a visible
      focus ring, and Enter works.
- [ ] **Step 4:** Run axe on both states. Expected: no violations.
- [ ] **Step 5:** Hold the products page's code: the 404 page stays until it arrives, and a second click does no harm. Let it fail:
      the error screen shows. Check a refresh, Back and Forward.
- [ ] **Step 6:** Update the docs. `CLAUDE.md` gets the new status and a line for the Figma page.
- [ ] **Step 7:** Run `npx tsc -b`, `npm run lint`, `npm run format:check`, `npm test` and `npm run build`. Expected: all pass.
- [ ] **Step 8:** Commit: `docs: describe the 404 page`
- [ ] **Step 9:** One reviewer checks all the code from Tasks 2 to 4, and follows the flow in the browser. Fix the findings in one
      pass, check that pass, and run Step 7 again.

**Stop:** links to the page, the stories and Figma, with the decisions made and what wasn't checked.
