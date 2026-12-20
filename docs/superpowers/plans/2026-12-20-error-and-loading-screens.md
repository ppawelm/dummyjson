# Error and Loading Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Style the error and loading screens, and keep the app's header when a page fails.

**Architecture:** A new `PageError` shows the message with `EmptyState`. It's the error boundary of a group inside `AppLayout`,
so React Router replaces only the page. `ErrorScreen` centers the same message and stays the root's error boundary.

**Tech Stack:** Figma Plugin API, React 19, React Router 8, Tailwind CSS 4, Vitest, Storybook.

**Spec:** `docs/superpowers/specs/2026-12-20-error-and-loading-screens-design.md`

## Global Constraints

- Copy the texts from the spec exactly.
- No new packages, and no changes to `EmptyState`, `Logo` or `Button`.
- Figma first (file `RzpYL4s3ZIFirMr1mCqTjc`). Don't edit "Sketches (draft)" or "Architecture (draft)".
- Commit on `main`, and don't push. Run `npx tsc -b` and the build too, because the hook doesn't.

## Review Focus

1. A page crashes after the user changed something: the logo leads to the list, and the change is still there (Task 2).
2. A page's code doesn't load, for example after a new release: the same message in the same frame (Task 2).
3. The login page crashes, where there's no header: the full screen shows (Task 2).
4. A toast is open when a page crashes: it stays (Task 2).
5. A short or 320 px window: nothing is cut off or scrolls sideways (Task 3).

---

### Task 1: Figma

- [ ] Save a version, "Before the error and loading screens".
- [ ] On "Components · Page parts (draft)", add `Page error`, `Error screen` and `Loading screen` from linked instances of
      `Empty state`, `Logo`, `App header` and the spinner icon, at desktop and phone size, with a note on when each one shows.
- [ ] Take screenshots, and check that nothing is cut off and that the copies are linked.

### Task 2: Code

**Files:**

- Create: `src/components/layouts/page-error/page-error.tsx`, with a story
- Modify: `error-screen.tsx` and `loading-screen.tsx`, each with a new story; `src/app/router.tsx`
- Test: create `src/app/page-failure.test.tsx`

**Interfaces:** `PageError()`, `ErrorScreen()` and `LoadingScreen()`, all without props.

- [ ] Write the tests, with mocked route files: new product crashes, edit product doesn't load, login crashes.

    | Test                                                                    | Asserts                                                                                                |
    | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
    | a page that crashes keeps the header, the toasts and the local changes  | alert and `h1`, "Sign out", one `main`, the toast; the logo opens the list without the deleted product |
    | a page whose code does not load shows the same message under the header | alert, "Sign out", one `main`                                                                          |
    | the login page has no header, so its error fills the screen             | alert, no link "Product Catalog", one `main`                                                           |
    | "Reload the page" reloads                                               | `location.reload` was called                                                                           |
    | the first page shows "Loading…" until its code is there                 | the status message, then the page                                                                      |

- [ ] Run `npx vitest run src/app/page-failure.test.tsx`. Expected: the header tests fail.
- [ ] Implement. In the router, a group with `ErrorBoundary: PageError` goes around everything inside `AppLayout`.
- [ ] Run the tests again. Expected: all pass.

### Task 3: Compare, docs and commit

- [ ] Screenshot the stories at 320 and 1280 px, and compare them with Figma. Check a 320 × 400 window too.
- [ ] README: the View button, and what happens when a page fails. `CLAUDE.md`: the status and the Figma list. Delete the unused
      `public/icons.svg`.
- [ ] Run `npx tsc -b`, lint, the format check, the tests and the build. Commit.
