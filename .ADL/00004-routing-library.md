---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-15 # when the record was last updated
decision-makers: pawel
---

# 00004. Use React Router in data mode for routing

## Context and Problem Statement

[ADR 00001](00001-react-build-tool.md) chose Vite without a framework, so the router is a separate choice. It's needed
now because every page depends on it, and because the filters, sorting and page number live in the URL.

Which routing library should the app use, and in which mode?

## Requirements

From the brief:

- Six routes, each code-split: `/login`, `/`, `/products/new`, `/products/:id`, `/products/:id/edit` and a 404 page.
- Filter, sort and page state lives in the URL, and survives a refresh and navigation.
- After login, the user goes to the catalog.

From earlier records:

- The router works in a client-only Vite app (ADR 00001).
- Only `router.tsx` imports route files, and only with `import()`. Features can't import `app/` (ADRs 00002 and 00003).

Inferred, not stated:

- _(inferred)_ Visitors who aren't logged in are sent to `/login`, then back to the page they asked for.
- _(inferred)_ URLs are readable, such as `/?q=lipstick&page=2`, and leave out default values.
- _(inferred)_ A bad value in the URL, such as `page=abc`, falls back to the default instead of breaking the page.
- _(inferred)_ The router doesn't load product data. The data-fetching library does, so there's one cache and the
  10-second rule lives in one place.

## Open Questions

1. **Which filter changes add a step to the browser history?** The brief doesn't say.
   _Answer (2026-12-15): typing in the search box replaces the current entry, so Back doesn't undo one letter at a
   time. Every other change, such as sorting or changing page, adds an entry. Any change except the page number goes
   back to page 1._
2. **How is the user's login checked?** That depends on the token-storage record. This record only checks that each
   router has a place for it.

## Considered Options

- **A. React Router 8.5.4, data mode** (`createBrowserRouter`)
- **B. React Router 8.5.4, declarative mode** (`<BrowserRouter>` with `React.lazy`)
- **C. TanStack Router 1.171.0, routes defined in code**
- **D. TanStack Router 1.171.0, routes defined by files**, with its Vite plugin. This is the setup its docs recommend.
- **E. wouter 3.13.0**, the smallest option

React Router's framework mode was already considered in ADR 00001.

The same small app was built with each option in a throwaway project, using this repo's ESLint and TypeScript config. It
had the six routes, a filter hook, a login redirect, an error screen and a loading state. The same 21 tests ran against
each one. Two separate checks compared what shows while a slow page loads, and confirmed that the login check also runs
when moving between pages. It did with A, B, C and E, and D uses the same mechanism as C.

|                                         | A. React Router, data | B. React Router, declarative | C. TanStack, code | D. TanStack, files   | E. wouter       |
| --------------------------------------- | --------------------- | ---------------------------- | ----------------- | -------------------- | --------------- |
| Tests passed                            | 20 of 21              | 20 of 21                     | 21 of 21          | 21 of 21             | 21 of 21        |
| Added to the main bundle (gzip)         | 33 kB                 | 16 kB                        | 28 kB             | 28 kB                | **4 kB**        |
| Length of `router.tsx`                  | **56 lines**          | 75 lines                     | 117 lines         | 29, plus route files | 91 lines        |
| Each page gets its own chunk            | Yes                   | Yes                          | Yes               | Yes                  | Yes             |
| Passes our lint rules                   | Yes                   | Yes                          | Yes               | No                   | Yes             |
| Login redirect and error screen         | Built in              | Written by hand              | Built in          | Built in             | Written by hand |
| While the next page loads               | Old page stays        | Loading text                 | Loading text      | Loading text         | Loading text    |
| Mistyped link path is a type error      | No                    | No                           | **Yes**           | Yes                  | No              |
| Missing `:id` is a type error           | With `generatePath`   | With `generatePath`          | Yes               | Yes                  | No              |
| Weekly npm downloads (8 to 14 Dec 2026) | 85 million            | Same package                 | 35 million        | Same package         | 3 million       |

The test that A and B failed made two separate filter changes in one click, and only the second one was kept. React
Router documents this: "Multiple calls to `setSearchParams` in the same tick will not build on the prior value."

TanStack's scores are after two changes to its settings. With the defaults, C passed 16 of 21. A search for `123` became
`/?q=%22123%22`, a typed `?q=1e3` was read as `1000`, and the loading state didn't show straight away.

## Recommendation

**Option A, React Router in data mode.** C is a close second.

- **It has the simplest setup.** One short route table covers lazy pages, the login check, the error
  screen and the 404. It's also the most widely used of the three libraries.
- **It fits the import rules as they are.** `lazy: () => import('./routes/products')` is exactly what ADR 00003 allows.
- **URLs are plain query strings** with no extra setup.
- The old page stays visible while the next one loads, and `useNavigation` can show progress.

Its weak spot is that search params are untyped strings. This app reads them in one place, so one pure, tested function
can parse them. The failed test has a simple answer: change several filters in one call.

Why not the others:

- **B (declarative)** is 17 kB smaller, but the login redirect, error screen and lazy loading have to be written by hand.
- **C (TanStack, code)** has the best types by far. It catches mistyped links and bad filter values. But its docs say
  code-based routing is "not recommended for most applications", and the route table was twice as long. The filter hook
  also has to name the route by an internal id (`/shell/`). **Choose C if typed links and search params matter more than
  a short, familiar setup.** It would pay off more with many pages that keep state in the URL.
- **D (TanStack, files)** generates a route file that imports every page and switches ESLint off for itself, so it
  bypasses the rule in ADR 00003. File names like `products.$id.edit.tsx` also break the kebab-case rule, and three of
  our lint checks failed.
- **E (wouter)** passed everything at 4 kB. But we'd write and maintain our own error boundary and login check. It's a good
  choice if bundle size matters most.

### Proposed setup

```text
src/
  config/paths.ts                         '/products/:id/edit' and the other paths, in one place
  app/router.tsx                          the route table, with lazy import() per page
  app/routes/*.tsx                        one thin file per page, exporting `Component`
  features/products/model/filters.ts      parse and serialize the filters, as pure functions
  features/products/hooks/use-product-filters.ts   connects them to `useSearchParams`
```

- Links to a product use `generatePath(paths.editProduct, { id })`, so a missing id is a type error.
- No `loader` or `action` is used for product data.
- The login check is a `middleware` on the parent of all private routes. It waits for the token-storage record. The
  address to return to must be a path inside the app, so a crafted link can't send users to another site.
- `RouterProvider` comes from `react-router/dom`, and everything else from `react-router`.

## Decision Outcome

Chosen option: "A. React Router 8.5.4, data mode", with the proposed setup above, because it has the simplest setup, fits
the import rules from ADR 00003 as they are, and keeps URLs readable without extra configuration.

### Consequences

- Good, because adding a page is one line in the route table plus one route file.
- Good, because the filter rules are pure functions that can be tested without a router.
- Bad, because the compiler doesn't catch a mistyped path in a link. Using `paths.ts` everywhere reduces the risk, but
  nothing enforces it.
- Bad, because it adds the most code to the main bundle, about 33 kB, partly for loaders and actions we won't use.
- Bad, because several filter changes at once have to be made in a single call.
- Neutral, because it needs Node.js 22.22.0 or later and React 19.2.7 or later. The README has to state the Node version.

### Confirmation

- `npm run build` writes a separate chunk for each page, and the products page doesn't load the product form.
- `npm run lint` passes, and fails if another file imports a route file.
- Tests for `filters.ts` cover defaults, bad values, and searches such as `123` and `a+b & c%`.
- Refreshing `/?q=a&page=2`, or going to the edit page and back, shows the same filters.

## Pros and Cons of the Options

### A. React Router, data mode

- Good, because `lazy`, `middleware`, `ErrorBoundary` and `HydrateFallback` are all route options.
- Good, because it's well known and widely documented.
- Good, because it has `useBlocker`, which could warn about unsaved form changes.
- Neutral, because it includes data loading that overlaps with the data-fetching library. We'd ignore it.
- Bad, because search params and link paths are plain strings.
- Bad, because it's the largest option.

### B. React Router, declarative mode

- Good, because it's the simplest form of a well-known library, at half the size of A.
- Bad, because it needs our own error boundary, login check and `React.lazy` helper.
- Bad, because the whole page was replaced by the loading text in the test. A different layout could limit that.

### C. TanStack Router, routes in code

- Good, because paths, path parameters and search params are all typed.
- Good, because `validateSearch` and `stripSearchParams` are made for filters in the URL.
- Good, because it kept both filter changes in the test that React Router failed.
- Bad, because it needs its own parse and serialize functions to get plain URLs.
- Bad, because its docs steer people to option D instead.
- Neutral, because types reach the features through a global declaration in `router.tsx`. No import rule is broken, but a
  feature still depends on the app's route table.

### D. TanStack Router, routes by file

- Good, because it's the recommended setup, with automatic code-splitting and the shortest router file.
- Bad, because it adds a Vite plugin and a generated file.
- Bad, because it conflicts with our rules on who imports route files, file names and fast refresh.

### E. wouter

- Good, because it's tiny, and passed every test.
- Good, because its `useSearchParams` works much like React Router's.
- Bad, because the login check, error boundary and lazy loading are ours to write.
- Bad, because `:id` in a link has to be filled in by hand, with no type check.

## More Information

Sources read on 2026-12-15:

- React Router: [Picking a mode](https://reactrouter.com/start/modes),
  [Route object](https://reactrouter.com/start/data/route-object),
  [createBrowserRouter](https://reactrouter.com/api/data-routers/createBrowserRouter),
  [useSearchParams](https://reactrouter.com/api/hooks/useSearchParams),
  [Error boundaries](https://reactrouter.com/how-to/error-boundary), and the 8.0.0 entry in the package's
  `CHANGELOG.md`.
- TanStack Router: [Overview](https://tanstack.com/router/latest/docs/framework/react/overview),
  [Code-based routing](https://tanstack.com/router/latest/docs/framework/react/routing/code-based-routing),
  [File-based routing](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing),
  [Code splitting](https://tanstack.com/router/latest/docs/framework/react/guide/code-splitting),
  [Search params](https://tanstack.com/router/latest/docs/framework/react/guide/search-params) and
  [Authenticated routes](https://tanstack.com/router/latest/docs/framework/react/guide/authenticated-routes).
- wouter: [README](https://github.com/molefrog/wouter), partly summarised.
- The npm registry: react-router 8.5.4 (2026-12-09), @tanstack/react-router 1.171.0 (2026-12-05), wouter 3.13.0
  (2026-09-30), and npm's download counts.
- The throwaway test, on Vite 8.4.3 and React 19.3.1, with jsdom instead of a real browser. Bundle sizes are compared with
  the same build without a router.

Not verified:

- Behaviour in a real browser, including scroll position and focus after navigation.
- Each version of the app was written once by one author. Someone who knows a library well might write less code.

Related: [ADR 00001](00001-react-build-tool.md), [ADR 00002](00002-application-architecture-and-directory-structure.md)
and [ADR 00003](00003-architecture-linter.md). Token storage and data fetching get their own records.
