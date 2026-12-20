---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-15 # when the record was last updated
decision-makers: pawel
---

# 00002. Use feature folders, following Bulletproof React, as the application architecture

## Context and Problem Statement

The repo has a bare Vite scaffold (`src/main.tsx`, `src/App.tsx`) and no application code. Before writing any, we need to
decide which folders exist, what belongs in each, and which folder may import which. [ADR 00001](00001-react-build-tool.md)
left this open (its open question 4), and the linter record needs the answer before its rules can be written.

Which architecture and directory structure should the product catalog use?

The options are sketched in Figma, in the same style as the wireframes. The file may not open for everyone, so the
chosen structure is also written out in this record.

| Board | Option                                                                                                  |
| ----- | ------------------------------------------------------------------------------------------------------- |
| A     | [Feature folders (Bulletproof React)](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=16-3) |
| B     | [Feature-Sliced Design 2.1](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=17-4)           |
| C     | [npm workspaces with `packages/ui`](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=17-148) |
| D     | [Flat folders by file type](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=17-257)         |

## Requirements

From the brief:

- Each page is code-split.
- The session's created, edited and deleted products are kept locally and applied on top of every fetched result.
- Filtering, sorting and pagination cover the entire matching result set, and their state lives in the URL.
- The author must be able to explain all of the code. "Clarity of your implementation" counts for more than polish.

From ADR 00001:

- A client-only single-page app, built with Vite.
- Lint rules enforce the boundaries. Only the data layer may import the API client, and UI components can't import
  business code.

From the decision-maker (2026-12-15):

- **A recognised, published standard wins** when goals conflict.
- The tricky rules (title match, price range, sort, pagination, applying local changes) are **pure TypeScript functions**
  with no React or data-fetching imports.
- **No `index.ts` files** that re-export a module. Files are imported directly.
- **More business areas may follow** (for example orders or stock). Each should fit in without touching products.
- Pages and feature components may call data hooks. Shared UI components never do.
- The optional product details page (`/products/:id`) is in scope.
- Unit and integration tests sit next to the code they cover. Browser tests live in a root `e2e/` folder.
- File and folder names use kebab-case.
- The record compares a folder for shared UI with a separate `packages/ui` package.

Inferred, not stated:

- _(inferred)_ The structure has to work whichever router, data-fetching library and UI library are chosen later.

## Open Questions

1. **Where do the shared UI components live: a folder in `src`, or a `packages/ui` package?** `.ADL/README.md` links to a
   design-system log in `packages/ui/.ADL/`, but that folder doesn't exist.
   _Answer (2026-12-15): compare both in this record. See options A and C. Choosing A settles it: a folder in `src`._
2. **What are the shared UI components built from?**
   _Answer (2026-12-15): a separate record. This one only reserves the folder and its import rules._
3. **What happens when someone edits or deletes a product they created in this session?** The wireframes mark it "to
   decide". The brief doesn't cover it. DummyJSON returns id 195 for every created product, and `PUT /products/195`
   returns 404, so sending the request and rolling back on failure would undo a valid change.
   _Proposed, not confirmed: give created products a local id, and change them locally without a request. The details
   belong in the data-layer record. The folder structure is the same either way._
4. **Is a second app planned, such as a shop for end users next to this one for managers?** It would favour option C.
   _Answer (2026-12-15): no. It was only a test of how far option A stretches._

## Considered Options

- **A. Feature folders**, following [Bulletproof React](https://github.com/alan2207/bulletproof-react)
- **B. Feature-Sliced Design 2.1** (FSD)
- **C. npm workspaces**: option A in `apps/catalog`, with the shared UI in `packages/ui`
- **D. Flat folders by file type** (`components/`, `hooks/`, `api/`, `utils/`), the simplest option

|                               | A. Feature folders                   | B. FSD 2.1                         | C. Workspaces                         | D. Flat                       |
| ----------------------------- | ------------------------------------ | ---------------------------------- | ------------------------------------- | ----------------------------- |
| Recognised standard           | Yes                                  | Yes, the strictest                 | Same as A, plus npm workspaces        | No                            |
| Without `index.ts` files      | Yes, its docs advise against them    | No, every slice must have one      | Yes, with one package export per file | Yes                           |
| A new "orders" area touches   | One feature folder, plus route files | `pages/` and `entities/`, at least | One feature folder, plus route files  | All 7 folders                 |
| Home for pure business rules  | None fixed, so we add `model/`       | `entities/product/model`           | Same as A                             | `utils/`, mixed with the rest |
| The two import rules in 00001 | Yes, as lint rules on folders        | Yes, plus its own linter, Steiger  | Yes, still through lint               | Only with extra naming rules  |
| New ideas to explain          | Few                                  | Many: layers, slices, segments     | A's, plus workspaces and a package    | None                          |

## Recommendation

**Option A, feature folders following Bulletproof React, with one addition: a `model/` folder for the pure rules.**

- It's a published standard, which was the top priority, and it agrees with the other answers: direct imports instead of
  `index.ts` files, kebab-case names, and tests next to the code.
- A new area is one new folder in `features/`, plus its route files.
- Both import rules from ADR 00001 become simple rules about folders.

Why not the others:

- **B (FSD)** is the strongest alternative, and its `entities/` layer suits an app with this much client-side logic. But
  its public API rule requires an index file per slice, which was ruled out. Leaving them out would mean claiming a
  standard while breaking one of its main rules. It also spreads products over three layers. **If index files are
  acceptable after all, B becomes a close call.**
- **C (workspaces)** pays off when a second app shares the UI. The expected growth is more areas, not more apps. It can
  be done later at low cost, because `components/ui` never imports from the rest of the app.
- **D (flat)** isn't a published standard, and each new area touches every folder.

### Proposed structure

> **Note (2026-12-20):** `app/` had grown to 21 files side by side, so they're now grouped. `layouts/` has the frames around
> the pages, `session/` has the login check, signing out and an expired session, and `navigation/` has the app's link and
> the way back to the list. `provider.tsx`, `router.tsx` and `routes/` stay where they are, and the import rules don't
> change. Older records name these files directly in `src/app/`.

```text
src/
  main.tsx
  app/                        puts everything together
    router.tsx                lazy import() per page
    provider.tsx              app-wide providers: data fetching, auth, toasts
    routes/                   one thin file per page
      login.tsx
      products.tsx
      product-details.tsx
      new-product.tsx
      edit-product.tsx
      edit-product.test.tsx   the integration test from the brief
      not-found.tsx
  features/
    auth/
      api/                    login request
      components/             login form
    products/
      api/                    requests, and the hooks that load and change data
      components/             table, cards, filters, form, delete dialog
      hooks/
        use-product-filters.ts   filter, sort and page state in the URL
        use-product-list.ts      combines server data, session changes and URL state
      model/                  Product type and pure rules: filter, sort, paginate, apply local changes
      stores/                 products created, edited or deleted this session
  components/
    ui/                       button, dialog, toast, form fields
    layouts/                  app shell
  lib/
    api-client.ts             base URL, Bearer token, 401 handling
    auth.ts                   the token store
  testing/                    fake API and render helpers
e2e/                          happy paths in a real browser
```

Only create a folder when it has a file to go in it.

### Proposed import rules

> **Note (2026-12-15):** [ADR 00003](00003-architecture-linter.md) adds a `config/` folder and fills gaps in this table. For
> example, `components/` can't import anything from `lib/`. Its rules table is the current one.

> **Note (2026-12-18):** Pages (`app/routes`) and a feature's `components/` import only the feature's `hooks/` and
> `model/`, never its `api/` or `stores/`. `api/` talks to the server only and doesn't import `stores/` or `hooks/`. The
> lint rules are in `eslint.boundaries.js`, and [ADR 00007](00007-data-layer.md) gives the reasons.

| Folder               | May import                                                         | May not import                                    |
| -------------------- | ------------------------------------------------------------------ | ------------------------------------------------- |
| `app/`               | `features/`, `components/`, `lib/`                                 | `lib/api-client`                                  |
| `features/<x>/`      | its own files, `components/`, `lib/`                               | other features, `app/`                            |
| `features/<x>/api`   | the same, and it's the only place that may import `lib/api-client` | the feature's `components/`                       |
| `features/<x>/model` | other `model/` files in the same feature                           | React, the data-fetching library, anything else   |
| `components/`        | other `components/` files                                          | `features/`, `app/`, `lib/api-client`, `lib/auth` |
| `lib/`               | other `lib/` files                                                 | everything else in `src/`                         |
| `testing/`           | anything. Only test files may import it                            |                                                   |

- Only `lib/`, `app/` and `features/<x>/api` may import the data-fetching library or custom cache, whichever the
  data-layer record chooses.
- Session changes live in `stores/`, apart from the cached server data. DummyJSON doesn't save them, so a refetch would
  overwrite them there.
- Route files stay thin, and only `router.tsx` imports them, with `import()`. A static import of a page or a form from
  the router or the app shell would pull it into the main bundle.
- The app shell shows the user and a log-out button. It gets both as props from `app/`, so `components/` stays free of
  auth code.
- Imports between folders use a `@/` alias for `src/`. Imports within a feature are relative.

### When a feature needs another feature

For example, a schedule page that shows product details and opens the product form in a dialog. Use the first of these
that works:

1. **Connect them in the route file.** The route passes one feature's component to the other as a prop. So forms don't
   navigate by themselves: they take `onSuccess` and `onCancel`, and work on a page or in a dialog.
2. **Allow a one-way import.** If a core area such as products is needed by several features, or by another feature's own
   logic, add an explicit exception to the lint rules. Others may import from `products`, never the reverse. This is our
   addition. Bulletproof React's docs recommend combining features at the application level.
3. **Split by what the user does.** If two kinds of user need different screens for the same data, give each its own
   feature (for example `product-management` and `shop`) on top of a shared `products` core.

Things with no business meaning, such as the current user or toasts, go in `lib/` or `components/`. The brief
needs none of these steps. They are the planned way to grow.

## Decision Outcome

Chosen option: "A. Feature folders, following Bulletproof React", with a `model/` folder for pure rules and the import
rules above, because it's a published standard that also fits the other requirements: direct imports, kebab-case names,
tests next to the code, and one new folder per business area.

### Consequences

- Good, because everything about products is in one folder, and a new area is one new folder plus its route files.
- Good, because the linter record can build its rules directly from the import table.
- Good, because the filter, sort, pagination and local-change rules can be tested without React or a network.
- Good, because moving to option C later is mostly moving files, if a second app appears.
- Bad, because `model/` and the one-way exception aren't part of Bulletproof React, so the README has to explain them.
- Bad, because the folders don't enforce anything. Until the linter is set up, the rules depend on review.
- Bad, because a domain shared by many features fits less naturally than in FSD, which has an `entities/` layer for it.
- Neutral, because the link to `packages/ui/.ADL/` in `.ADL/README.md` no longer applies, and was removed with this record.

### Confirmation

- `src/` matches the tree above, with no `index.ts` files that re-export a module.
- `npm run lint` fails when a feature imports another feature, when a UI component imports from `features/` or the API
  client, and when `model/` imports React. This starts once the linter record is implemented.
- `npm run build` writes a separate chunk for each page, and the products page doesn't load the product form's chunk.
- The unit tests for `model/` run without rendering a component.

## Pros and Cons of the Options

### A. Feature folders (Bulletproof React)

- Good, because everything about products is in one folder.
- Good, because its imports go one way only (shared → features → app), and its docs show ESLint rules for that and for
  blocking imports between features.
- Good, because its docs recommend direct imports. They say barrel files "can cause issues for Vite to do tree shaking
  and can lead to performance issues".
- Neutral, because its docs say you don't need every folder in every feature.
- Bad, because it has no fixed place for pure business rules. Our `model/` folder is an addition, borrowed from FSD's
  name for the same thing.
- Bad, because it's one author's reference project, not a formal specification. It was last pushed on 2026-05-14.

### B. Feature-Sliced Design 2.1

- Good, because it's a specification with fixed layers, one import rule and its own linter.
- Good, because its docs describe "thick clients", with a lot of client-side logic, as suitable for an `entities/` layer.
- Good, because details being in scope gives `features/delete-product` two pages that use it, which is the docs' test
  for a feature.
- Bad, because "every slice (and segment on layers that don't have slices) must contain a public API definition", in
  practice an index file.
- Bad, because products are spread over `pages/`, `features/` and `entities/`.
- Bad, because layers, slices and segments all need explaining for an app with six routes.
- Neutral, because its linter, Steiger, is in beta (0.10.0) and can't take custom rules (see ADR 00001).

### C. npm workspaces with `packages/ui`

- Good, because the UI gets its own `package.json` and its own list of dependencies.
- Good, because it would make the existing link to `packages/ui/.ADL/` correct.
- Bad, because the benefit comes with a second app, and none is expected.
- Bad, because the current scaffold would have to move to `apps/catalog`, and there'd be more config to explain.
- Neutral, because lint rules are still needed. npm workspaces don't stop a package from importing something it hasn't
  declared.

### D. Flat folders by file type

- Good, because there's nothing to learn.
- Bad, because it isn't a published standard, which was the top priority.
- Bad, because buttons and product components share `components/`, so the rule "UI can't import business code" can't be
  written per folder.
- Bad, because nothing separates one business area from another.

## More Information

Sources read on 2026-12-15:

- Bulletproof React: [Project structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md),
  the file tree of `apps/react-vite`, and its `.eslintrc.cjs`, which enforces kebab-case file and folder names.
- Feature-Sliced Design: [Overview](https://feature-sliced.design/docs/get-started/overview),
  [Layers](https://feature-sliced.design/docs/reference/layers),
  [Slices and segments](https://feature-sliced.design/docs/reference/slices-segments),
  [Public API](https://feature-sliced.design/docs/reference/public-api),
  [Excessive entities](https://feature-sliced.design/docs/guides/issues/excessive-entities) and
  [Authentication](https://feature-sliced.design/docs/guides/examples/auth) (partly). They were read as source files in
  the `feature-sliced/documentation` repository.
- npm: [Workspaces](https://docs.npmjs.com/cli/v11/using-npm/workspaces) (the introduction only).
- The npm registry, for `steiger` 0.10.0 (2026-11-09).
- A throwaway build of option A's routes with stand-in modules, on Vite 8.4.3. Each page got its own chunk, and the form
  used by the create and edit pages got a shared one that the list page didn't load.
- The live DummyJSON API. There are 194 products. Two `POST /products/add` calls both returned id 195, and
  `PUT /products/195` returned 404.

Not verified:

- How npm workspaces resolve undeclared imports wasn't tested here. The point in option C is from general knowledge of
  how npm installs packages into a shared `node_modules`.
- How much index files would affect this app's bundle size wasn't measured.

Related: [ADR 00001](00001-react-build-tool.md). The architecture linter, router, data fetching and local changes, token
storage, UI components and testing strategy get their own records.
