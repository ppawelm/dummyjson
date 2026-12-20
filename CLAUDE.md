# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This is a take-home assignment: a React product catalog backed by the DummyJSON REST API. The full brief is in
`take-home-asignment.txt` (the filename's spelling is intentional; don't rename it). Read it before making scope or
behavior decisions.

Scripts (npm only):

- `npm run dev` starts Vite. `npm run build` runs `tsc -b` and then `vite build`. `npm run preview` serves the build.
- `npm run analyze` builds in the mode `analyze` and opens Vite DevTools on port 9999, with the bundle's sizes behind the
  orange Rolldown icon. It runs until it's stopped.
- `npm run lint` (ESLint), `npm run format` (Prettier, writes), `npm run format:check`.
- `npm test` runs Vitest once. One file: `npx vitest run src/app/layouts/app-layout.test.tsx`. One test: add `-t "name"`.
- `npm run storybook` serves Storybook on port 6006. `npm run build-storybook` builds it.
- A Husky pre-commit hook runs lint, the format check and the tests.

Architecture: feature folders, following Bulletproof React ([ADR 00002](.ADL/00002-application-architecture-and-directory-structure.md)).
The import rules are enforced by `eslint.boundaries.js` ([ADR 00003](.ADL/00003-architecture-linter.md)), so lint fails on a
wrong import. The reasons for each choice are in the ADRs in `.ADL/`.

- `src/app`: what puts the features together. `provider.tsx` and `router.tsx` start the app, and `layouts/` has the frames
  around the pages. `session/` has the login check, signing out and an expired session. `navigation/` has the app's link
  and the way back to the list. `routes/` has one lazy page file per route. Only `router.tsx` imports route files, and
  only with `import()`. Each page names its browser tab with `PageTitle` from `src/components/layouts`.
- `src/features/<name>/`: `api/` (TanStack Query calls to the server), `hooks/` (the feature's public face), `model/`
  (plain TypeScript, no npm imports), `components/`, and `stores/` (products only). A feature may not import another
  feature, and pages and components use `hooks/`, never `api/` or `stores/`.
- `src/components/ui` and `src/components/layouts`: shared components. They know nothing about features or data.
- `src/lib`: the API client (only a feature's `api/` may import it), the token in `auth.ts` and the query client.
  `src/config`: paths and other constants. `src/testing`: the fake API and render helpers, for tests only.

Data flow: a feature's `api/` fetches through `src/lib/api-client`, its `hooks/` combine the result with the session's
local changes (`stores/`) using the pure functions in `model/`, and routes and components read only the hooks.

The way back: every link stores the address of the filtered list in the history entry's state: on the list its own, on any
other page the one that the page received (`src/app/navigation/use-list-href.ts`, ADR 00016). So "Back to products" works
from every page.

React Compiler memoizes components and hooks in every build, also in the tests and in Storybook (ADR 00017).

- Don't add `memo`, `useMemo` or `useCallback` for speed. Use the last two when an effect or a subscription depends on the
  value.
- While rendering, don't read a value that can change outside React, such as `getAccessToken()`. The compiler can keep showing
  the old one, and lint doesn't report it. Use a hook that subscribes, such as `useAccessToken()`
  from `src/lib/auth.ts`, or write one with `useSyncExternalStore`.

Status: the shared components, auth (the token, route guards, session expiry), the login page, the products data layer
(queries, filtering, local changes, writes), the products page (filters in the URL, the list, deleting), the product
details page, the product form (new product and edit product), the 404 page, the error screens and the loading screen are
built. There is no `e2e/` folder yet.

## Fixed requirements from the brief

- React 19 + TypeScript, Tailwind CSS (responsive for mobile and desktop), ESLint + Prettier.
- **npm only**: commit `package-lock.json`.
- Each route is code-split: `/login`, `/` (products), `/products/new`, `/products/:id/edit`, the optional
  `/products/:id`, and a 404 page.
- Data-fetching library (e.g. TanStack Query) or a custom cache. A product query response is **fresh for 10 seconds**
  for the same query. The refetch policy and cache retention are separate decisions, and both must be documented.
- `Authorization: Bearer <token>` on authenticated product and category requests. Log in with `POST /auth/login`
  (demo credentials `emilys` / `emilyspass`).
- The README must cover: setup, the npm commands (install, dev, test, lint), demo credentials, token-storage
  trade-offs, data-fetching/caching choices, the local-mutation approach, key assumptions, and one improvement to
  prioritize with more time.

## Behavior that is easy to get wrong

- **Search matches the product title only.** DummyJSON search can return products whose titles don't match, so filter
  the results client-side by title.
- **DummyJSON can't combine search with category, and has no price-range filter.** Filtering, sorting and pagination
  must apply to the _entire_ matching result set, and the page count must reflect the filtered total. If any filter is
  applied client-side, pagination must be done client-side too, over the full filtered set, not just over one server
  page.
- **Filter, sort and pagination state live in URL query parameters**, so a view survives navigation and refresh.
- **Writes are simulated by DummyJSON** and don't persist. Keep a session-local overlay of created, edited and deleted
  products, and apply it on top of every fetched result, including refetches. An edited product must re-evaluate
  against the active filters. Optimistic updates must roll back on failure. The overlay doesn't need to survive a page
  refresh. State this limitation in the UI or the README.
- **The integration test the brief requires:** with a filter active, edit a product so it no longer matches. Assert
  that it disappears from the filtered list, and that after a refetch it is still absent and the list is correct.
- UX requirements: loading, empty and error states; form validation with messages tied to their fields; a toast after
  create, update and delete; confirmation before delete; keyboard operability; labeled fields. Debouncing the title
  search is encouraged.

## Figma comes first for UI components

Every component drawn in Figma must match its code one to one: the same components, names, variants (as props),
slots, text styles, colors, spacing, corners and states. This covers `src/components/ui`, `src/components/layouts` and
the components in `src/features/*/components`.

**Whenever a UI component is added, changed, split or removed, update Figma first**, then change the code to match.
Before calling the work done, screenshot the component's stories and compare them with its Figma node. If they differ,
fix whichever side is wrong and compare again. Don't let code introduce a variant, prop or look that Figma doesn't have.

Figma file: [dummyjson](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc) (file key `RzpYL4s3ZIFirMr1mCqTjc`). It
may not open for everyone. Pages:

- [Foundations (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=64-2): colors, spacing, corners,
  typography ([text styles](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=64-96))
- [Components · Basics (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=70-2): icons, button,
  icon button, badge, thumbnail, text link, logo, card, pagination
- [Components · Forms (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-447): input, select,
  textarea, field, image URL row (filled, empty, invalid), price range
- [Components · Feedback (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-449): alert, toast
  (also with a button), tooltip, [dialog](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=119-51),
  [confirm dialog](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=74-249), empty state,
  skeleton
- [Components · Page parts (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-451): app header,
  page header, page error, error screen, loading screen
- [Components · Table (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=133-706): the generic
  [table](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=122-200), table header cell, table cell
- [Components · Product parts (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-453): filter
  bar, product status badge, [product table](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=123-1026),
  product card, product list, delete product,
  [product form](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=252-4250) with its skeleton and toasts,
  [product details](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=284-4609) with its skeleton, the product
  loader that both pages use, image gallery, details row
- [Components · Auth parts (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=163-2): login form
- [Login (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=166-2): the login page in 6 states, at
  desktop and phone size, with the sketch and the reasons for the design
- [Products (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=209-2): the products page in 12 states,
  at desktop and phone size, and its default state at 768 px
- [Product form (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=259-2): the new and edit pages in 12
  states, at desktop and phone size, and the edit form at 768 px
- [Product details (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=286-2): the page of one product in
  10 states, at desktop and phone size, and its default state at 768 px
- [Not found (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=277-5149): the 404 page, signed in and
  signed out, at desktop and phone size
- [Sketches (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=0-1): page wireframes
- [Architecture (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=16-2): the options in ADR 00002

## Storybook and Playwright MCP servers

Use these to reuse components and to check UI work in a real browser. They don't replace the Vitest tests (ADR 00011).

**Storybook** (`.mcp.json`, served by `@storybook/addon-mcp`) only works while `npm run storybook` is running on port 6006. If its tools are missing, start Storybook, then ask the user to reconnect with `/mcp`.

- Before writing UI, look up existing components and their props with `docs-list` and `docs-show`. Don't guess props or
  story IDs.
- After a change, find the affected stories with `stories-changed` or `stories-find-by-component`.
- Figma still comes first: a component that Storybook lacks gets drawn in Figma before it's coded.

**Playwright** (`.mcp.json`) starts by itself through `npx`. Claude Code asks you to approve it the first time.

- To screenshot a story for the Figma comparison, open
  `http://localhost:6006/iframe.html?id=<story-id>&viewMode=story`, which shows the story without Storybook's own UI.
- Set the width with `browser_resize`, because the story's viewport setting doesn't apply there. Check 320 px, and a
  desktop width too if the layout changes.
- Use it on the running app (`npm run dev`) to check whole flows: login, filters kept in the URL after a refresh, the
  create, edit and delete toasts, and keyboard use.
- Save screenshots in `.playwright-mcp/`, which Git ignores.

## Architecture decisions

Record architecture and technology decisions (tooling, libraries, structure, token storage, caching policy) with the
`/adr` skill (`.claude/skills/adr/SKILL.md`). The records go in `.ADL/`, following `.ADL/README.md` and
`.ADL/template.md`. The skill proposes
options and a recommendation, but the user makes and accepts every decision. Don't mark a record `accepted` without
their explicit approval.
