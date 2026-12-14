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

## Architecture decisions

Record architecture and technology decisions (tooling, libraries, structure, token storage, caching policy) with the
`/adr` skill (`.claude/skills/adr/SKILL.md`). The records go in `.ADL/`, following `.ADL/README.md` and
`.ADL/template.md`. The skill proposes
options and a recommendation, but the user makes and accepts every decision. Don't mark a record `accepted` without
their explicit approval.
