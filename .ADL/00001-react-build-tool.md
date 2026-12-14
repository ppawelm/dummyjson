---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-14 # when the record was last updated
decision-makers: pawel
---

# 00001. Use Vite with the React + TypeScript template as the build tool

## Context and Problem Statement

The repo is empty apart from the brief (`take-home-asignment.txt`). Before any code can be written, the project needs a
build tool, and that choice sets up the dev server, the production build, how routes are split, and how tests run.
react.dev now recommends starting with a framework, and an Nx monorepo was also suggested.

The decision-maker also wants the architecture enforced by a linter. For example, only the data layer may import the API
client, and UI components may not import business-domain modules. Some project setups have this built in (Nx), and
others need a separate tool, so the linter options were researched alongside the build tools. The decision-maker later
moved the choice of linter to its own record. The research is kept below for it, and this record decides only the
build tool.

The build tool also decides how tests run. The brief requires one integration test, and the decision-maker wants two
kinds of test:

- **Integration tests** with a fake API, covering many scenarios.
- **End-to-end (e2e) tests**, which run the happy paths in a real browser against the real DummyJSON.

The test runner for the integration tests has to fit the build tool. An e2e tool drives the running app in a browser,
so it works with any build option. The testing strategy and its tools get their own record.

The app is a management platform for a product catalogue, used by logged-in staff to search, create, edit and delete
products. It isn't e-commerce: there's no shop, no shopper-facing product pages and no checkout. So it doesn't need
server-side rendering (SSR), incremental static regeneration (ISR) or static pre-rendering. Those help with public
pages: search engines, first load for anonymous visitors, and shared content. This app has none. The brief also gives
three reasons against them:

- **Every product and category request carries the user's token.** To render those pages on the server, the server
  would need the token too, usually in a cookie. That would tie the token-storage decision to server rendering.
- **Product edits only exist in the browser.** DummyJSON doesn't save writes, so the session's edits live in the
  browser. A server-rendered page would show DummyJSON's unchanged data first, and then the edits would appear. ISR
  would never see them.
- **No server would host it.** The app only runs locally (open question 3).

If a public, shopper-facing storefront were added later, server rendering could be added for it then. React Router's
docs call its modes "additive", so an app in data mode could move to framework mode without starting over.

Two practical constraints apply as well. The brief expects that time may run out, so a setup that's quick to get
working matters. And the reviewers clone the repo and run it on their own machines, not ours.

Which build tool and project setup should the product catalogue use?

## Requirements

From the brief:

- React 19 and TypeScript.
- Routing with code-splitting for each page: `/login`, `/`, `/products/new`, `/products/:id/edit`, optionally
  `/products/:id`, and a 404 page.
- Tailwind CSS, with responsive layouts.
- ESLint and Prettier configured.
- npm as the package manager, with `package-lock.json` committed.
- The README lists the npm commands to install, start locally, run tests and run the linter.
- An integration test: edit a product so that it no longer matches an active filter, then check the list before and
  after a refetch.
- The reviewers will discuss the solution, and the author must be able to explain all of it, including trade-offs.
- Time is limited: "If you run out of time, submit what you have and briefly explain what remains and how you would
  approach it."

From the decision-maker (2026-12-14):

- An **architecture linter** enforces import boundaries between layers. The examples given:
    - The API-client code can only be imported by the data layer.
    - UI components can't import business-domain modules.
- Tools that do this out of the box are preferred.
- **No server rendering.** The app is a management platform for a product catalogue, used by logged-in users. It isn't
  an e-commerce shop, so it doesn't use SSR, ISR or static pre-rendering. It's a client-only SPA.
- **Integration tests** never call the real DummyJSON API. They use a fake API, and cover many scenarios: error
  handling, form validation, edge cases, and the brief's required test. They run with `npm test`.
- **E2e tests** run in a real browser against the real DummyJSON, and only cover the happy paths: log in, filter, edit
  and delete. They have their own npm script, so `npm test` never needs the network.

Inferred, not stated in the brief:

- _(inferred)_ There's no backend of our own. DummyJSON is the only one.
- _(inferred)_ Every route except `/login` needs a logged-in user, and visitors who aren't logged in are sent to
  `/login`. The brief only says to redirect to the catalogue after login, so this is our assumption.
- _(inferred)_ A reviewer should be able to clone the repo and run it with `npm install` and one start command, without
  learning extra tooling.
- _(inferred)_ Less configuration and fewer concepts are better, because the brief values "the clarity of your
  implementation" over polish, and every tool has to be explained in the interview.
- _(inferred)_ The test runner should share the app's build config, so that path aliases, JSX and CSS handling match.
- _(inferred)_ It has to run on the local Node.js version, v24.22.1 (checked with `node -v` on 2026-12-14), and npm
  11.19.1.
- _(inferred)_ The README and `package.json` (`engines`) state the Node.js version reviewers need, because the tools
  set a minimum. For example, Vitest 5.1.2 needs Node `^22.12.0 || ^24 || >=26`, and React Router 8.5.4, if it's
  chosen, needs `>=22.22.0`.
- _(inferred)_ A quick setup matters, because of the time limit in the brief.
- _(inferred)_ Boundary violations should show up in the editor and fail `npm run lint`, so they're caught where the
  brief's linter already runs rather than in a separate step.

## Open Questions

1. **Does the hiring team use Nx, or is showing monorepo skills a goal of this submission?** If so, that's a reason to
   pick option 4 even though the app itself doesn't need it. Nothing in the brief mentions it.
   _Answer (2026-12-14): unknown. The decision-maker doesn't know whether the hiring team uses Nx. This is still open._
2. **Should the router be decided in this record or in its own?** Option 2 decides the router too (React Router). With
   options 1, 4 and 5, the router (for example React Router in data mode, or TanStack Router) is a separate decision.
   _Answer (2026-12-14): in its own ADR. This record only covers the build tool and project setup._
3. **Will the app be deployed (for example to a static host), or only run locally by the reviewers?** All options can
   produce static files, so this is unlikely to change the outcome, but it decides whether the README needs deploy
   instructions and SPA fallback routing.
   _Answer (2026-12-14): local only. Reviewers run it with npm, and no deploy steps or SPA fallback routing are
   needed._
4. **What are the layers?** The examples name an API client, a data layer, UI components and business-domain modules.
   The exact folders and the allowed directions (for example pages → domain → data → API client, with UI components
   depending on nothing in the app) are needed to write the rules. Any of the linters below can express them. This
   probably belongs in its own record on the folder structure, written before the rules.
   _Answer (2026-12-14): deferred. It will be answered when it's needed, in the folder-structure or linter record._
5. **Is a dependency graph wanted, for the README or the interview?** Only dependency-cruiser draws one (option F). If
   it's wanted, it can sit alongside an ESLint-based linter.
   _Answer (2026-12-14): deferred to the linter record._
6. **Should the architecture linter be chosen in this record?**
   _Answer (2026-12-14): no. It gets its own record. The linter research below is kept for that record._

## Considered Options

### Build tool and project setup

1. **Vite** (`react-ts` template), a client-only single-page app, with a separate router library
2. **React Router framework mode** in SPA mode (`ssr: false`), which runs on Vite
3. **Next.js** (App Router)
4. **Nx workspace** with `@nx/react` and Vite. Its architecture rule is built in, so each layer becomes its own library.
5. **Rsbuild** (`react` template)
6. **Parcel**
7. **Create React App** (`react-scripts`), the old default

### Architecture linter

Nx's rule (option A) is only available with build option 4. All the others work with any build option.

- **A. Nx `@nx/enforce-module-boundaries`**. Projects get tags, and dependency rules are set between the tags.
- **B. `eslint-plugin-boundaries`**. Folders are mapped to element types, with allow/deny rules between the types.
- **C. Sheriff** (`@sheriff-arch/sheriff-core` and `@sheriff-arch/eslint-plugin-sheriff`). Folder modules get tags, and
  each module has a public API in `index.ts`.
- **D. `eslint-plugin-import-x`, rule `no-restricted-paths`**. Zones of target and from folders.
- **E. ESLint's built-in `no-restricted-imports`**, configured per folder.
- **F. dependency-cruiser**. A separate CLI with regex rules on paths, which can also draw dependency graphs.
- **G. Steiger**. A linter for the Feature-Sliced Design folder structure.
- **H. No architecture linter**, relying on conventions and code review.

How the linters compare. The versions are from the npm registry, queried on 2026-12-14. The behaviour is from each
tool's docs, read on the same day.

| Linter                            | Latest                      | Rules expressed as                                               | Folders inside one app?                                       | Runs in                       | Notes                                                                                                                                 |
| --------------------------------- | --------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| A. `@nx/eslint-plugin`            | 24.1.1 (2026-12-12)         | Project tags with `depConstraints`                               | **No**, "between different projects" only                     | ESLint (editor and CI)        | Peer `eslint ^9 \|\| ^10`, `typescript ^5.8 \|\| ^6`                                                                                  |
| B. `eslint-plugin-boundaries`     | 7.4.5 (2026-11-25)          | Element types by folder pattern, rule `boundaries/dependencies`  | Yes                                                           | ESLint (editor and CI)        | Flat config. Needs `eslint-import-resolver-typescript` (4.4.6) for TS path aliases. `boundaries/element-types` is a deprecated alias. |
| C. Sheriff                        | 0.21.1 (2026-11-21)         | Tags on folder modules, `depRules`, `index.ts` as the public API | Yes                                                           | ESLint plugin, or its own CLI | Peer `typescript >=4.8 <7`. Renamed from `@softarc/*`, whose packages are now marked deprecated. Pre-1.0.                             |
| D. `eslint-plugin-import-x`       | 4.20.2 (2026-12-14)         | `zones` with `target` and `from` folders                         | Yes                                                           | ESLint (editor and CI)        | Peer `eslint ^8.57 \|\| ^9 \|\| ^10`. One rule from a general import plugin.                                                          |
| E. ESLint `no-restricted-imports` | ESLint 10.17.0 (2026-12-11) | Banned import names and patterns                                 | Not by itself: it doesn't look at where the importing file is | ESLint                        | Built in. Static imports only.                                                                                                        |
| F. `dependency-cruiser`           | 18.9.1 (2026-12-08)         | `forbidden` rules with `from` and `to` path regexes              | Yes                                                           | Its own CLI                   | Draws graphs (dot and others). `tsConfig` option for tsconfig `paths`. Node `^22 \|\| ^24 \|\| >=26`.                                 |
| G. `steiger`                      | 0.10.0 (2026-11-09)         | Built-in Feature-Sliced Design rules                             | Yes, for that folder structure only                           | Its own CLI, language server  | "Not extendable with more rules". "In beta".                                                                                          |

Versions of the build tools, also from the npm registry on 2026-12-14:

| Package                                                 | Latest  | Last published        | Notes                                                                                           |
| ------------------------------------------------------- | ------- | --------------------- | ----------------------------------------------------------------------------------------------- |
| `react` / `react-dom`                                   | 19.3.1  | 2026-12-14            |                                                                                                 |
| `vite`                                                  | 8.4.3   | 2026-12-14            | Node `^20.19.0 \|\| >=22.12.0`                                                                  |
| `create-vite`                                           | 9.4.1   | 2026-12-14            |                                                                                                 |
| `@vitejs/plugin-react`                                  | 6.3.1   | 2026-12-02            | Peer `vite ^8.0.0`                                                                              |
| `vitest`                                                | 5.1.2   | 2026-12-10            | Peer `vite ^6.4.0 \|\| ^7 \|\| ^8`; Node `^22.12.0 \|\| ^24 \|\| >=26`                          |
| `@tailwindcss/vite` / `tailwindcss`                     | 4.3.5   | 2026-12-09            | Peer `vite ^5.2.0 \|\| ^6 \|\| ^7 \|\| ^8`                                                      |
| `react-router` / `@react-router/dev`                    | 8.5.4   | 2026-12-09            | Node `>=22.22.0`; `@react-router/dev` peer `vite ^7 \|\| ^8`, `typescript ^5.1 \|\| ^6 \|\| ^7` |
| `next`                                                  | 16.5.1  | 2026-12-13            | Peer `react ^18.2.0 \|\| ^19.0.0`; Node `>=20.9.0`                                              |
| `nx` / `@nx/react` / `@nx/vite` / `create-nx-workspace` | 24.1.1  | 2026-12-12            | `@nx/react` peer `react >=18 <20`; `nx` and `@nx/react` peer `typescript ^5.8.0 \|\| ^6.0.0`    |
| `@rsbuild/core` / `create-rsbuild`                      | 2.3.10  | 2026-12-10            | Node `^20.19.0 \|\| >=22.12.0`                                                                  |
| `parcel`                                                | 2.16.4  | 2026-11-29            |                                                                                                 |
| `react-scripts`                                         | 5.0.1   | 2026-12-04 (metadata) | Peer `typescript ^3.2.1 \|\| ^4`                                                                |
| `eslint`                                                | 10.17.0 | 2026-12-11            | Node `^20.19.0 \|\| ^22.13.0 \|\| >=24`                                                         |
| `typescript-eslint` / `@typescript-eslint/parser`       | 8.76.0  | 2026-12-14            | Peer `typescript >=4.8.4 <6.1.0`                                                                |
| `typescript`                                            | 7.0.2   | 2026-12-14            | Too new for `typescript-eslint`, see below                                                      |

**TypeScript version.** `typescript-eslint` 8.76.0 only supports TypeScript below 6.1. Linting TypeScript is required by
the brief, so the project stays on TypeScript 6.0 whichever option is chosen, until `typescript-eslint` supports 7. Nx's
own limit (`^5.8 || ^6`) and Sheriff's (`<7`) therefore cost nothing extra.

## Recommendation

**Build option 1 (Vite with the `react-ts` template, as a client-only SPA) with linter option B
(`eslint-plugin-boundaries`).** The router gets its own record.

Why Vite:

- **It fits the app.** The app talks only to DummyJSON and needs nothing from a server. Vite produces exactly that: a
  static SPA, with a dev server and a production build, and very little configuration.
- **Code-splitting is easy to show and explain.** Each page is a dynamic `import()` (via the router's `lazy` or
  `React.lazy`), and Vite emits a chunk per page. The brief asks for this explicitly, and with Vite the splitting is
  visible in the code rather than hidden inside a framework.
- **The rest of the toolchain sits on top of Vite.** Vitest 5.1.2 and `@tailwindcss/vite` 4.3.5 both declare Vite 8 as
  a peer, so tests and Tailwind reuse the same config. That keeps the required integration test simple to set up.
- **It's on react.dev's list.** react.dev names Vite first among the build tools for starting without a framework, and
  shows `npm create vite@latest my-app -- --template react-ts`.

Why `eslint-plugin-boundaries`:

- **It's built for this exact job.** Folders like `src/api`, `src/data`, `src/domain` and `src/ui` become element types,
  and one `boundaries/dependencies` rule says which may import which. Both of the requested examples fit directly. Its
  docs say: "Violations are ordinary ESLint errors: editor squiggles, CI failures".
- **It needs no extra step.** It runs inside ESLint, which the brief already requires, so `npm run lint` checks the
  architecture too, and the README needs no extra command.
- **It works on folders inside one app**, so the app doesn't have to be split into separate projects to get the rules.
- **It's mature and maintained.** Version 7.4.5 was published 2026-11-25, its docs cover flat config, and its TypeScript
  guide covers path aliases through `eslint-import-resolver-typescript`.

Why not the other build options:

- **React Router framework mode (option 2)** is the strongest alternative, and react.dev recommends it. It adds route
  modules, type generation, a build-time pre-render of the root route (which needs `@react-router/node`) and a
  `HydrateFallback`. In SPA mode, only the root route can have a `loader`. Those concepts would need explaining but
  don't help this app. Choose it if you also want React Router's data APIs without wiring up the router yourself.
- **Nx (option 4)** is the only option with the architecture rule built in, which is what the new requirement asks for.
  But the rule works only "between different projects in the repository", so to enforce the layers, each one (API
  client, data, domain, UI) would have to be its own Nx library with its own config and tags. The Nx docs describe
  this with `type:app`, `type:feature`, `type:ui` and `type:util` tags. For a single small app, that's a lot of
  structure to explain, and reviewers would have to learn Nx's config and commands too. Option B gives the same rules
  on plain folders. If open question 1 turns out to be yes, Nx becomes the better choice. Nx can also be added later
  with `npx nx@latest init`.
- **Next.js (option 3)** is server-first, and this app rules out server rendering (see the problem statement). Server
  components, the App Router conventions and the client/server split would all need explaining for an app with no
  server needs, and the auth token lives in the browser anyway.
- **Rsbuild (option 5)** and **Parcel (option 6)** are fine bundlers, but Vitest needs Vite as a peer, so either one
  would mean two build pipelines or a different test runner.
- **Create React App (option 7)** isn't on react.dev's list, and `react-scripts` 5.0.1 only supports TypeScript up to 4.

Why not the other linters:

- **Sheriff (C)** is the closest alternative. Its tags and `index.ts` public APIs are a good fit, but it's pre-1.0
  (0.21.1) and was renamed recently.
- **`no-restricted-paths` (D)** handles simple rules ("this folder can't import that one"), but each rule is a list of
  folder pairs, which gets long as layers grow.
- **`no-restricted-imports` (E)** doesn't look at where the importing file is, so on its own it can't express "only the
  data layer may import the API client".
- **dependency-cruiser (F)** runs as a separate CLI rather than in ESLint, so violations don't show in the editor. It's
  still worth adding later if a graph is wanted (open question 5).
- **Steiger (G)** only checks the Feature-Sliced Design structure, and can't take custom rules.
- **No linter (H)** doesn't meet the requirement.

## Decision Outcome

Chosen option: "1. Vite, with its React + TypeScript (`react-ts`) template, as a client-only SPA", because the app is a
management platform for a product catalogue used by logged-in users, not an e-commerce shop, so it needs no server
rendering of any kind, and a plain client-side build is all it needs. The integration tests also run on Vitest, which
shares Vite's config. The router and the architecture linter are decided in their own records.

### Consequences

- Good, because the setup is small, with `index.html`, `vite.config.ts` and `src/`, and is quick to get working within
  the brief's time limit.
- Good, because Vitest and `@tailwindcss/vite` use the same config, so the integration tests and Tailwind need no
  separate build pipeline.
- Good, because route-level code-splitting is plain dynamic `import()`, which is easy to show and explain in review.
- Good, because a server-rendering framework can still be adopted later if a public storefront appears. For example,
  React Router's framework mode runs on Vite.
- Bad, because the router, data fetching, route-level code-splitting and the architecture linter have to be chosen and
  wired up by hand. Each gets its own record.
- Bad, because react.dev's general advice is to start with a framework, so the README needs a sentence explaining why
  this app doesn't.
- Neutral, because the project stays on TypeScript 6.0 until `typescript-eslint` supports 7. That applies to every
  option.

### Confirmation

- The project is created with `npm create vite@latest` and the `react-ts` template, and `package.json` lists `vite` and
  `@vitejs/plugin-react` with no server-rendering framework (`next`, `@react-router/dev` and the like).
- `npm run build` writes a static `dist/` with a separate JavaScript chunk for each lazily loaded page.
- `npm test` runs Vitest using the Vite config, without a separate build setup.
- `package.json` has an `engines.node` range, and the README states the Node.js version, so that it covers Vite and
  Vitest's minimums.
- `npm run lint` runs with `typescript-eslint` on a TypeScript version it supports.

## Pros and Cons of the Options

### 1. Vite (`react-ts`), client-only SPA

- Good, because it has the least configuration and the fewest concepts. The setup is `index.html`, `vite.config.ts` and
  `src/`.
- Good, because Vitest and `@tailwindcss/vite` plug into the same config (both list Vite 8 as a peer).
- Good, because route-level code-splitting is explicit dynamic imports, which is easy to show in review.
- Good, because react.dev names it first among build tools for starting without a framework.
- Neutral, because the router, data fetching and code-splitting have to be wired up by hand. react.dev's from-scratch
  page suggests React Router or TanStack Router, and TanStack Query for REST data.
- Neutral, because architecture rules need a separate linter (B, C, D or F), since Vite has none built in.
- Bad, because react.dev's general advice is to start with a framework, so the choice needs a sentence of justification
  in the README.

### 2. React Router framework mode, SPA mode (`ssr: false`)

- Good, because react.dev lists it among its recommended full-stack frameworks, and it runs on Vite, so Vitest and
  Tailwind still fit.
- Good, because the modes page lists "intelligent code splitting", type-safe `href`, and type-safe route modules.
- Good, because `react-router build` writes static files to `build/client`, ready for any static host with a fallback
  to `index.html`.
- Bad, because the docs say `ssr: false` "only disables runtime server rendering". The root route is still rendered at
  build time, which needs `@react-router/node`.
- Bad, because in SPA mode "you cannot include a `loader` in any other routes" unless they are pre-rendered, so data
  loading goes through `clientLoader`, which is one more concept next to the data-fetching library.
- Bad, because the router is decided by the build-tool choice.
- Neutral, because architecture rules need a separate linter, the same as option 1.
- Unverified: how the code-splitting works exactly. The "Automatic Code Splitting" page wasn't read.

### 3. Next.js (App Router)

- Good, because react.dev recommends it first, and it splits code by route automatically.
- Good, because it supports static export, which "doesn't require a server" (per react.dev).
- Bad, because it is built around server rendering and React Server Components, which this app rules out: it's for
  logged-in users only, and its edits exist only in the browser. Explaining where code runs adds review overhead.
- Bad, because Next.js has its own bundler and dev server, so tests need a separate setup (for example Vitest with its
  own config).
- Unverified: Next.js docs weren't read for this record, only react.dev's summary and the npm registry.

### 4. Nx workspace (`@nx/react` and `@nx/vite`)

- Good, because it's the only option with an architecture rule built in (`@nx/enforce-module-boundaries`, see
  linter A).
- Good, because it can use Vite under the hood (`@nx/vite` peer `vite ^5 || ^6 || ^7 || ^8`) and supports React 19
  (`@nx/react` peer `react >=18 <20`).
- Good, because it adds caching, a task graph, generators and module-boundary rules, which pay off "as teams and
  codebases grow" (Nx "What is Nx?" page).
- Good, because it would show monorepo experience if the reviewers value that (open question 1).
- Bad, because its rule works only between Nx projects. To enforce the layers, the app has to be split into several
  libraries, each with its own config and tags.
- Bad, because with one app, the caching and task graph have little to work on.
- Bad, because reviewers have to learn the Nx config and commands, on top of the npm commands the brief requires.
- Neutral, because Nx 24.1.1 limits TypeScript to `^5.8.0 || ^6.0.0`. That's no real cost, because `typescript-eslint`
  8.76.0 already requires TypeScript below 6.1.
- Neutral, because it can be added later with `npx nx@latest init`, which supports single projects ("Whether a monorepo,
  single project, or something in between").
- Unverified: the Nx React docs page returned an empty body three times, so the exact setup command, the preset for a
  single standalone app, and any Nx Cloud prompts during setup are not confirmed. Nx's guidance on app and library size
  wasn't found (those pages returned 404).

### 5. Rsbuild

- Good, because react.dev lists it among the build tools, and it is fast (it's built on Rspack).
- Bad, because Vitest needs Vite as a peer. Testing would need a second pipeline or a different test runner.
- Unverified: Rsbuild docs weren't read. Only the npm versions were checked.

### 6. Parcel

- Good, because react.dev lists it, and it needs almost no configuration.
- Bad, because of the same Vitest issue as Rsbuild.
- Unverified: Parcel docs weren't read. Only the npm version was checked.

### 7. Create React App

- Bad, because react.dev no longer lists it, and `react-scripts` 5.0.1 supports only TypeScript `^3.2.1 || ^4`.
- Unverified: the npm `deprecated` field for `react-scripts` came back empty, so the registry doesn't mark it
  deprecated. The React team's announcement about it wasn't read.

### A. Nx `@nx/enforce-module-boundaries`

- Good, because it comes with Nx, with no extra package to pick, and it runs in ESLint with flat config
  (`nx.configs['flat/base']`).
- Good, because tags can have several dimensions (for example `scope:*` and `type:*`), with exact, regex or glob
  matching. "Projects without any tags cannot depend on any other projects", so new code is checked by default.
- Bad, because it applies only "between different projects in the repository". It can't check folders inside one
  project, so it only works with build option 4 and with the app split into libraries.
- Neutral, because it's limited to `typescript ^5.8 || ^6`, which costs nothing here (see the note on TypeScript
  above).

### B. `eslint-plugin-boundaries`

- Good, because it works on folders inside a single app. "Element descriptors match folders."
- Good, because the rule format fits the requirement directly: element types such as `api-client`, `data`, `domain`
  and `ui`, plus one `boundaries/dependencies` rule with `default: "disallow"` and allow-lists.
- Good, because violations are ordinary ESLint errors, so they show in the editor and fail `npm run lint`.
- Good, because the docs cover flat config, and a TypeScript guide covers path aliases.
- Neutral, because TypeScript path aliases need `@typescript-eslint/parser` and `eslint-import-resolver-typescript`
  (4.4.6) set up as an import resolver.
- Neutral, because the rule names changed recently. `boundaries/element-types` is a deprecated alias of
  `boundaries/dependencies`, so older blog posts and examples use names that are now deprecated.
- Unverified: the docs don't state which ESLint versions are supported. The package's `peerDependencies` say only
  `eslint >=6.0.0`, and support for ESLint 10 specifically wasn't confirmed.

### C. Sheriff

- Good, because folder modules get tags, with placeholders such as `'src/app/<domain>/<type>'`, and `depRules` say
  which tags may import which. That fits a domain-by-layer structure.
- Good, because it also enforces public APIs. Anything not exported from a module's `index.ts` stays internal to it.
- Good, because it runs as an ESLint plugin (`@sheriff-arch/eslint-plugin-sheriff`, peer `eslint ^8 || ^9 || ^10`) or
  as its own CLI.
- Bad, because it's pre-1.0 (0.21.1), and the packages were renamed from `@softarc/*` to `@sheriff-arch/*` recently.
  The old packages are marked deprecated on npm.
- Bad, because the barrel files (`index.ts`) it relies on add files and indirection to a small app.
- Neutral, because its docs say "Modularity for TypeScript Projects" and name no framework. Use with React wasn't
  checked further.

### D. `eslint-plugin-import-x`, `no-restricted-paths`

- Good, because simple folder rules are easy to write: `{ "target": "./src/ui", "from": "./src/domain" }`.
- Good, because the plugin is often already installed for other import rules, and its peer covers ESLint 10.
- Bad, because the rules are deny-lists of folder pairs, so "only `data` may import `api`" needs a zone for every
  other folder, and a new folder isn't covered by default.
- Unverified: its docs page doesn't mention flat config or path aliases.

### E. ESLint `no-restricted-imports`

- Good, because it's built into ESLint, with nothing to install.
- Bad, because it restricts what is imported, not where it's imported from. Per-folder rules would depend on
  flat-config `files` blocks, which its rule page doesn't cover, so that wasn't verified here.
- Bad, because it "applies to static imports only, not dynamic ones".

### F. dependency-cruiser

- Good, because its `forbidden` rules with `from` and `to` path regexes can express any layering, including group
  matches (`$1`).
- Good, because it can draw dependency graphs (dot and other formats), which could illustrate the architecture in the
  README or the interview.
- Good, because the `tsConfig` option reads `compilerOptions` from `tsconfig.json` (the docs mention `paths` as a
  reason to use it).
- Bad, because it's a separate CLI. Violations don't show in the editor, and it needs its own npm script.

### G. Steiger

- Good, because it checks layer imports and public APIs out of the box, if the app follows Feature-Sliced Design.
- Bad, because it only works with Feature-Sliced Design, and "Steiger is not extendable with more rules", so it can't
  express rules that differ from that.
- Bad, because it's "in beta" (0.10.0), and it's a separate CLI, not an ESLint plugin.

### H. No architecture linter

- Good, because it adds nothing to set up.
- Bad, because it doesn't meet the decision-maker's requirement, and boundaries would depend on review alone.

## More Information

Sources read on 2026-12-14:

- [react.dev: Creating a React App](https://react.dev/learn/creating-a-react-app). It recommends Next.js (App Router),
  React Router and Expo, with TanStack Start (beta) and RedwoodSDK as "other frameworks". It says "Full-stack frameworks
  do not require a server" and that all of them support SPAs. It refers to "React Router (v7)", although the current
  release is 8.5.4. No date is shown on the page.
- [react.dev: Build a React app from Scratch](https://react.dev/learn/build-a-react-app-from-scratch). It names Vite,
  Parcel and Rsbuild. It suggests React Router or TanStack Router for routing, TanStack Query, SWR or RTK Query for
  REST data, and route-based code-splitting.
- [Vite: Getting Started](https://vite.dev/guide/) (v8.4.2 in the page header). It requires Node.js 20.19+ or 22.12+,
  and lists the `react-ts` and `react-compiler-ts` templates.
- [React Router: Picking a Mode](https://reactrouter.com/start/modes) and
  [React Router: Single Page App (SPA)](https://reactrouter.com/how-to/spa) (latest 8.5.4).
- [Nx: What is Nx?](https://nx.dev/docs/getting-started/intro) and
  [Nx: Add to an Existing Project](https://nx.dev/docs/getting-started/start-with-existing-project).
- Nx module boundaries: [Enforce Module Boundaries](https://nx.dev/features/enforce-module-boundaries),
  [the knowledge-base page](https://nx.dev/docs/kb/enforce-module-boundaries) and
  [Tag in multiple dimensions](https://nx.dev/docs/guides/enforce-module-boundaries/tag-multiple-dimensions).
- eslint-plugin-boundaries: [README](https://github.com/javierbrea/eslint-plugin-boundaries),
  [Quick start](https://www.jsboundaries.dev/docs/quick-start/),
  [TypeScript support](https://www.jsboundaries.dev/docs/guides/typescript-support/) and
  [Rules](https://www.jsboundaries.dev/docs/rules/) (docs for 7.4.5).
- Sheriff: [README](https://github.com/sheriff-arch/sheriff),
  [Introduction](https://sheriff-arch.github.io/sheriff/docs/introduction),
  [Module boundaries](https://sheriff-arch.github.io/sheriff/docs/module_boundaries),
  [Dependency rules](https://sheriff-arch.github.io/sheriff/docs/dependency-rules) and
  [Configuration](https://sheriff-arch.github.io/sheriff/docs/configuration).
- [eslint-plugin-import-x: no-restricted-paths](https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/no-restricted-paths.md).
- [ESLint: no-restricted-imports](https://eslint.org/docs/latest/rules/no-restricted-imports).
- dependency-cruiser: [README](https://github.com/sverweij/dependency-cruiser),
  [rules reference](https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md) (partly
  summarised), [options reference](https://github.com/sverweij/dependency-cruiser/blob/main/doc/options-reference.md)
  and [FAQ](https://github.com/sverweij/dependency-cruiser/blob/main/doc/faq.md).
- [Steiger README](https://github.com/feature-sliced/steiger).
- The npm registry (`npm view`), for the versions, dates, engines and peer dependencies in the tables above.

Not verified:

- The Nx React docs (`https://nx.dev/docs/technologies/react/introduction` and two variants of it) returned HTTP 200
  with an empty body.
- Nx's pages on project dependency rules and project size returned 404, so Nx's own advice on how to size apps and
  libraries wasn't read.
- The Next.js, Rsbuild and Parcel docs weren't read.
- Which TypeScript version `create-vite` 9.4.1's `react-ts` template installs wasn't checked.
- Which ESLint versions `eslint-plugin-boundaries` supports: its docs don't say, and its peer range is only
  `eslint >=6.0.0`.

Related: the router choice, the data-fetching library choice, the folder and layer structure (open question 4), and the
testing strategy and tools are expected to get their own records.
