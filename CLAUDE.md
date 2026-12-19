# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This is a take-home assignment: a React product catalog backed by the DummyJSON REST API. The full brief is in
`take-home-asignment.txt` (the filename's spelling is intentional; don't rename it). Read it before making scope or
behavior decisions.

**No application code exists yet**: there's no `package.json`. Once the
project is scaffolded, replace this section with the real npm scripts (dev, build, lint, format, test, single test)
and a short architecture overview.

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
  icon button, badge, thumbnail, text link, card, pagination
- [Components · Forms (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-447): input, select,
  textarea, field, image URL row, price range
- [Components · Feedback (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-449): alert, toast,
  tooltip, [dialog](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=119-51),
  [confirm dialog](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=74-249), empty state,
  skeleton
- [Components · Page parts (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-451): app header,
  page header
- [Components · Table (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=133-706): the generic
  [table](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=122-200), table header cell, table cell
- [Components · Product parts (draft)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=76-453): filter
  bar, product status badge, [product table](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=123-1026),
  product card, image gallery, details row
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
