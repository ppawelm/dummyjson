---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-15 # when the record was last updated
decision-makers: pawel
---

# 00003. Use eslint-plugin-boundaries to enforce the import rules

## Context and Problem Statement

[ADR 00002](00002-application-architecture-and-directory-structure.md) decided which folder may import which, but
folders don't enforce anything. Until a linter does, the rules depend on review.
[ADR 00001](00001-react-build-tool.md) compared eight linters and recommended `eslint-plugin-boundaries`, but left the
choice to this record. It's needed now because the next step, the router, creates the first real folders.

Which tool should check the import rules, and how strict should it be?

## Requirements

From ADR 00001:

- Only the data layer may import the API client, and UI components can't import business code.
- Tools that do this out of the box are preferred.
- _(inferred there)_ Violations show up in the editor and fail `npm run lint`.

From ADR 00002:

- Every row of its import table can be checked, including the rules about npm packages: no React in `model/`, and the
  data-fetching library only in `lib/`, `app/` and `features/<x>/api`.
- Only `router.tsx` imports route files, and only with `import()`.
- A new feature folder is covered without changing the rules for products.
- A one-way exception between two features can be added later.
- There are no `index.ts` files that re-export a module.

From the decision-maker (2026-12-15):

- **A file in a folder nobody planned fails lint** until that folder is added to the rules.

Inferred, not stated:

- _(inferred)_ It has to work with the installed versions: ESLint 10.17.0, TypeScript 6.0.3 and typescript-eslint 8.76.0.
- _(inferred)_ The config has to be short enough to explain in the interview.

## Open Questions

1. **Should a file in an unplanned folder, such as `src/utils/`, fail lint?** If not, ESLint's `no-restricted-imports`
   is enough on its own.
   _Answer (2026-12-15): yes._
2. **Is a dependency graph wanted, for the README or the interview?** This was left open in ADR 00001 (its question 5).
   Only dependency-cruiser draws one, so it would mean a second tool.
   _Proposed (2026-12-15): no. The decision-maker was told and didn't object. It can be added later on its own._
3. **Does `eslint-plugin-boundaries` work with ESLint 10?** ADR 00001 couldn't confirm it.
   _Answer (2026-12-15): yes, tested with 10.17.0. Its docs say version 5 and later support "ESLint v9 and above"._

## Considered Options

- **A. `eslint-plugin-boundaries`** 7.4.5, with `eslint-import-resolver-typescript` 4.4.6
- **B. ESLint's built-in rules**, `no-restricted-imports` with `no-restricted-syntax`. The simplest option that checks
  anything.
- **C. `eslint-plugin-import-x`** 4.20.2, rule `no-restricted-paths`, with the same built-in rules for what it can't see
- **D. Sheriff** 0.21.1
- **E. dependency-cruiser** 18.9.1
- **F. No architecture linter**

Two options from ADR 00001 no longer apply. Nx's rule needs an Nx workspace, and Steiger only checks Feature-Sliced
Design.

Options A, B and C were tested in a throwaway project with the repo's ESLint version and a small version of ADR 00002's
folder tree. It had 48 violations and 31 valid files. The violations included relative, nested and odd paths, type
imports, `import()` and a new `orders` feature. B and C were tested twice: as a single rule, and with ESLint's other
built-in rules added.

|                                        | A. boundaries                  | B. Built-in rules  | C. import-x + built-in      |
| -------------------------------------- | ------------------------------ | ------------------ | --------------------------- |
| Violations caught                      | **48 of 48**                   | 47 of 48           | 45 of 48                    |
| Caught by the single rule alone        | 48 (two rules)                 | 38                 | 33                          |
| Valid files flagged                    | 0                              | 0                  | 0                           |
| New dev dependencies                   | 2                              | **0**              | 2                           |
| Config length, formatted with Prettier | **124 lines**                  | 189 lines          | 149 lines                   |
| How it decides                         | Real file                      | Text of the import | Real file, partly text      |
| A new feature is covered automatically | Yes                            | Yes                | Yes, by listing folders     |
| Without the import resolver            | 27, and 13 valid files flagged | Doesn't use one    | **12, and nothing flagged** |

What B and C missed matters little. Both missed an import from an unplanned folder inside the same feature, but the file
in that folder is itself an error. C also missed `import()` with a template string, and `import('…').T` types.

## Recommendation

**Option A, `eslint-plugin-boundaries`, in allow-list mode:** every import is an error unless a rule allows it. **B is a
close second.** All three can enforce the rules, so this is about which config is easier to explain and change.

- **It reads like the rules table.** Each folder gets a name, and each rule says which names it may import. B says the
  same with regular expressions over import text, repeated for each folder depth.
- **It does the job out of the box**, which ADR 00001 preferred. B needs helper code of our own to build its rules.
- It has the shortest config, and it caught everything.
- It follows imports to the real file, so it doesn't depend on how a path is written.

Why not the others:

- **B (built-in rules)** needs no new packages and no resolver, so there's less to break. The price is about 190 lines of
  our own regex code. It also only works if imports between folders always use `@/`, and relative imports never leave the
  folder or feature. ADR 00002 already asks for that, and B would enforce it. **Choose B if no extra dependencies matters
  more than a config that's easy to read.**
- **C (import-x)** has A's dependencies and still needs B's rules next to it. If its resolver breaks, it fails silently.
- **D (Sheriff)** relies on `index.ts` files as public APIs, according to ADR 00001's research. ADR 00002 rules those out.
  Whether Sheriff can work without them wasn't checked.
- **E (dependency-cruiser)** is a separate command, and its errors don't show in the editor.
- **F (no linter)** doesn't meet the requirement.

### Proposed rules

These are ADR 00002's import rules, with its gaps filled in. Changes are in bold.

> **Note (2026-12-17):** [ADR 00013](00013-router-free-ui-links.md) adds a rule this table doesn't show:
> `components/ui` may not import `react-router`. It's a `no-restricted-imports` rule in `eslint.config.js`.

| Folder               | May import                                                              | npm packages                         |
| -------------------- | ----------------------------------------------------------------------- | ------------------------------------ |
| `main.tsx`           | `app/`                                                                  | Any                                  |
| `app/`               | `features/`, `components/`, `lib/` except `api-client`, **`config/`**   | Any                                  |
| `features/<x>/`      | its own files, `components/`, `lib/` except `api-client`, **`config/`** | Any except the data-fetching library |
| `features/<x>/api`   | its own files except `components/`, `lib/`, **`config/`**               | Any                                  |
| `features/<x>/model` | `model/` in the same feature                                            | None                                 |
| `components/`        | `components/`                                                           | Any except the data-fetching library |
| `lib/`               | `lib/`, **`config/`**                                                   | Any                                  |
| **`config/`**        | `config/`                                                               | **None**                             |
| `testing/`           | anything                                                                | Any                                  |

- **`config/` is a new folder** for constants with no logic, starting with the URL paths. Features need those for links,
  and they can't import `app/`.
- **`components/` can't import `config/`.** Shared UI gets its links as props.
- **`components/` can't import any of `lib/`.** ADR 00002 allows only other `components/` files, but then names only
  `api-client` and `auth` as banned, so `lib/` in general was unclear. A helper for class names would live in
  `components/`.
- **Test files may import anything**, and only they may import `testing/`.
- **Type-only imports follow the same rules.** A type from another feature is still a dependency on it.
- **Styles and images** can be imported by `main.tsx`, `app/`, `components/` and a feature's `components/`.
- `e2e/` is outside `src/`, so these rules don't cover it.

> **Note (2026-12-18):** Two rules were added after this record was accepted. Pages (`app/routes`) and a feature's
> `components/` may not import any feature's `api/` or `stores/`, only its `hooks/` and `model/`. A feature's `api/` may
> not import its `stores/` or `hooks/`. [ADR 00007](00007-data-layer.md) gives the reasons.

### Settings that matter

For option A, each of these was switched off in the test to see what it does:

| Setting                             | Without it                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| `eslint-import-resolver-typescript` | `@/` imports can't be followed: 27 of 48 caught, and 13 valid files flagged            |
| `checkAllOrigins: true`             | npm packages aren't checked: 41 of 48 caught                                           |
| `checkUnknownLocals: true`          | Imports from unplanned folders aren't checked: 46 of 48 caught                         |
| All three                           | 4 of 48 caught and no valid file flagged, so lint passes while checking almost nothing |

With only the resolver missing, the flagged valid files make the problem obvious. `checkUnknownLocals` is what makes it
visible, so it should stay on.

## Decision Outcome

Chosen option: "A. `eslint-plugin-boundaries`", in allow-list mode with the proposed rules above, because its config reads
like the rules table, it does the job out of the box, and it fails on files in unplanned folders.

### Consequences

- Good, because breaking an import rule fails `npm run lint` and shows in the editor.
- Good, because new folders are a deliberate choice: someone has to add them to the rules.
- Bad, because every new kind of folder needs a config change, even for a quick experiment.
- Bad, because it adds two dev dependencies and a config that has to be explained. The test config was 124 lines, without
  custom messages. It belongs in its own file, next to `eslint.config.js`.
- Bad, because wrong settings can silently turn most checks off, as the table above shows.
- Bad, because some default error messages are long or cryptic ("Denied by policy at index 11"). The important rules need their
  own `message`.
- Neutral, because `src/App.tsx` from the Vite scaffold isn't in ADR 00002's tree, so lint fails until it's removed.
- Neutral, because the `@/` alias has to be set up at the same time, in both TypeScript and Vite.

### Confirmation

- For each row of the rules table, a temporary file that breaks it makes `npm run lint` fail. The files are then
  deleted. A passing run alone proves little, because a misconfigured plugin passes too.
- `npm run lint` passes on the real code.
- Once a test runner is chosen, those checks can become a permanent test.
- ADR 00002 has a marked note pointing here for `config/` and the `components/` rule.

## Pros and Cons of the Options

### A. `eslint-plugin-boundaries`

- Good, because it caught all 48 violations and flagged no valid file.
- Good, because it has a rule for files outside the planned folders (`no-unknown-files`).
- Good, because it checks `import()`, type imports, re-exports and relative paths.
- Good, because a one-way exception between two features takes one extra rule.
- Neutral, because 7.4.5 uses new names (`policies`, file categories), so older examples online use deprecated ones.
- Bad, because it has its own vocabulary to learn: elements, categories, policies, and the last matching policy wins.

### B. ESLint's built-in rules

- Good, because there's nothing to install and no resolver that can break.
- Good, because it caught 47 of 48, and the 48th is covered by another error.
- Good, because it can be an allow-list too, with patterns such as "`@/` not followed by `components/`".
- Good, because every message is our own text.
- Neutral, because it bans `@/features/products/…` inside `products`, which fits ADR 00002's rule that imports within a
  feature are relative.
- Bad, because it needs helper code and dense regular expressions, with a config block for each folder depth.
- Bad, because `no-restricted-imports` alone caught only 38. It needs `no-restricted-syntax` for `import()`, type
  expressions and unplanned folders.
- Bad, because when two config blocks match a file, the later one replaces the earlier one's options. A one-way exception
  needs its own block. In the test, a shortcut opened the exception to every feature.

### C. `eslint-plugin-import-x`, `no-restricted-paths`

- Good, because it follows imports to the real file, and `except` turns a ban into an allow-list.
- Good, because a one-way exception is one extra entry.
- Bad, because the rule alone caught 33 of 48. It can't see npm packages or files in unplanned folders.
- Bad, because the config has to read the folder names in `src/features` to keep features apart.
- Bad, because without its resolver it caught 12 of 48 and flagged nothing, so a broken setup looks fine.

### D. Sheriff

Not tested. From ADR 00001's research:

- Good, because it runs in ESLint and has tags for features and layers.
- Bad, because it relies on `index.ts` files.
- Bad, because it's pre-1.0 and was renamed recently.

### E. dependency-cruiser

Not tested. From ADR 00001's research:

- Good, because its rules can express any layering, and it can draw a dependency graph.
- Bad, because it's a separate command, and violations don't show in the editor.

### F. No architecture linter

- Good, because there's nothing to set up or explain.
- Bad, because the rules would depend on review alone.

## More Information

Sources read on 2026-12-15:

- eslint-plugin-boundaries 7.4.5 docs: [Quick start](https://www.jsboundaries.dev/docs/quick-start/),
  [Installation](https://www.jsboundaries.dev/docs/installation/),
  [Settings](https://www.jsboundaries.dev/docs/settings/),
  [Selectors](https://www.jsboundaries.dev/docs/selectors/),
  [the `dependencies` rule](https://www.jsboundaries.dev/docs/rules/dependencies/),
  [the `no-unknown-files` rule](https://www.jsboundaries.dev/docs/rules/no-unknown-files/) and
  [TypeScript support](https://www.jsboundaries.dev/docs/guides/typescript-support/), plus the package's README.
- The npm registry: `eslint-plugin-boundaries` 7.4.5 (2026-11-25), `eslint-import-resolver-typescript` 4.4.6
  (2026-12-04), `eslint-plugin-import-x` 4.20.2 (2026-12-14) and `dependency-cruiser` 18.9.1 (2026-12-08).
- The throwaway tests, on ESLint 10.17.0, TypeScript 6.0.3, typescript-eslint 8.76.0 and Node.js 24.22.1. They used a
  stand-in for the data-fetching library, which isn't chosen yet.

Not verified:

- Violations showing in an editor. The tests only ran ESLint from Node.js.
- Sheriff and dependency-cruiser weren't tested. Their points come from ADR 00001.
- Whether B or C can be written more briefly. Each config was tuned for this test, but by one author.
- Lint speed on a larger codebase. The test project had about 80 files.

Related: [ADR 00001](00001-react-build-tool.md) has the first linter comparison.
[ADR 00002](00002-application-architecture-and-directory-structure.md) has the folder structure and import rules. The
router gets the next record.
