---
status: proposed # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-20 # when the record was last updated
decision-makers: pawel
---

# 00017. Use React Compiler, in its stable Babel version

## Context and Problem Statement

React 19 doesn't memoize components or values by itself. Today the app has eight `useCallback` and five `useMemo` calls, written
by hand, and no `memo`. React Compiler adds memoization while the app is built. The decision-maker asked to add it.

`@vitejs/plugin-react` 6 supports two versions: the original one, which runs in Babel, and a port to Rust. Should the app use
the compiler, and if so, which version?

## Requirements

From the decision-maker (2026-12-20):

- React Compiler is added to the project.

Inferred:

- The app behaves the same as before, and the integration test that the assignment requires still passes.
- It works with Vite 8.4.3, `@vitejs/plugin-react` 6.3.1 and React 19.3.1, in the app, in Vitest and in Storybook.
- The setup is easy to explain in the review of the assignment.

## Open Questions

1. **What happens to the `useMemo` and `useCallback` calls that exist?** React's docs recommend leaving them, or testing
   carefully before removing them. They also name effect dependencies as a common reason to keep them. The proposal is to
   leave all of them in this change. Four aren't needed, with or without the compiler: `logIn` in `use-login.ts`, `actions` in
   `use-product-filters.ts`, `split` in `use-product-details.ts` and `markedData` in `use-products.ts`. They could go in a
   separate commit. **Not answered yet.** The calls stay as they are in this change.

## Considered Options

- A. Do nothing: no compiler.
- B. The compiler in Babel, with `reactCompilerPreset`.
- C. The compiler in Rust, with `react({ compiler: true })`.

| Option | Status, according to its docs | New dev dependencies                                                                                         | Build time | All JavaScript, gzipped |
| ------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------- | ----------------------- |
| A      | -                             | None                                                                                                         | 0.9 s      | 244.9 kB                |
| B      | Stable, 1.0.0                 | `babel-plugin-react-compiler` 1.0.0, `@rolldown/plugin-babel` 0.3.2, `@babel/core` 7, `@types/babel__core` 7 | 4.2 s      | 263.2 kB                |
| C      | Experimental                  | `oxc-transform-react` 0.156.0                                                                                | 1.1 s      | 263.2 kB                |

### Trial

Run on 2026-12-20 on a copy of the project, on Windows 10 with Node.js 24.22.1. The build times are from the third of three builds.

- **The output of B and C is the same,** byte for byte, in every file.
- **Size:** 18.3 kB more JavaScript in total, gzipped. The main file grows by 1.6 kB, to 169.4 kB.
- **What is compiled:** Babel's report has 104 functions that were compiled and one that was skipped, `useCreateProduct`,
  because it has a `try`/`finally` without a `catch`. It still works, without the compiler's memoization.
- **Storybook** builds with B.
- **Speed:** the script time of the production builds in Chromium, with the CPU slowed down 4 times, a fake API and 50 rows on the
  page. Each number is the median of 8 runs, with the lowest and the highest.

    | Step                                | Without the compiler | With it (C)      |
    | ----------------------------------- | -------------------- | ---------------- |
    | Opening the list                    | 422 ms (359–939)     | 413 ms (386–845) |
    | 11 key presses in the search field  | 448 ms (414–577)     | 273 ms (259–348) |
    | Showing the results after the pause | 81 ms (71–90)        | 62 ms (56–138)   |

    Typing needs 39% less script time. For one key, that is about 25 ms instead of 41 ms on the slowed-down CPU. Opening the list
    doesn't change in a way that the trial can show.

- **Tests:** 828 of 829 passed, with B and with C. The same one failed: a sign-in that finishes on the 404 page didn't bring back
  the name and "Sign out".

### The bug that the trial found

`AppLayout` reads the name and the token from plain variables in `src/lib/auth.ts` while it renders, and calls `useLocation()`
only to render again after a navigation. That breaks a rule of React: the output depends on something that isn't props, state
or context. The compiler reuses the old header, because none of its inputs changed. ESLint doesn't report it.

The fix is needed for B and for C: `auth.ts` tells its listeners when the token or the name changes, and `AppLayout` reads both
with `useSyncExternalStore`. In the trial, the 58 tests of the header, the session, the 404 page and failed pages passed with
A, B and C. No other component in `src` reads changing values this way.

One thing changes for the user. The name and "Sign out" leave the header as soon as someone signs out, and not only when the
login page opens.

## Recommendation

**Option B**, the compiler in Babel, with the fix in `AppLayout`.

- It's the stable version, and the only one that React's installation page describes for Vite.
- Its cost is about 3 seconds per build and three more packages than C. Users get the same files.
- C is faster and simpler to set up, but its docs call it experimental, and the React plugin only accepts versions below 0.157,
  while 0.163.0 is the newest. Because the output is the same, moving to C later is a small change.

A is a fair choice too. The app is already fast enough on a normal computer, where one key press takes about 10 ms.

## Decision Outcome

Chosen option: "B. The compiler in Babel", as recommended: it's the stable version, and the one that React's docs describe for
Vite (decided 2026-12-20).

### Consequences

- Good, because typing in the filters needs less work, and new code rarely needs `useMemo` or `useCallback`.
- Good, because the header now follows the session by itself, and no longer needs a navigation to show a change.
- Bad, because users download 18.3 kB more JavaScript in total, gzipped, and a build takes about 3 seconds longer.
- Bad, because code that breaks the rules of React can fail only when it's compiled, as `AppLayout` did. A component must not
  read a value that can change from outside React while it renders. It subscribes to it, with `useSyncExternalStore`.
- Neutral, because `"use no memo"` at the top of a component turns the compiler off for it, to find out if a bug comes from
  there.

### Confirmation

Checked on 2026-12-20, with the compiler on:

- All 831 tests pass, two of them new: one for the header, and one for `onSessionChange` in `src/lib/auth.ts`.
- The build and the Storybook build pass, and both contain compiled components.
- In Chromium, on the production build with a fake API: signing in and out updates the header, also when the sign-in finishes on
  the 404 page. An edited product leaves the filtered list and stays away after a refetch.

Vitest and Storybook read `vite.config.ts`, so they always run the compiled code.

## Pros and Cons of the Options

### A. Do nothing

- Good, because there's nothing to install, and the build stays the fastest.
- Good, because the code runs as it's written, which is easier to debug.
- Bad, because every key press in the filters renders the whole page, unless we memoize by hand.

### B. React Compiler in Babel

- Good, because it's the original version, and stable since 1.0.
- Good, because it can report what it compiled and what it skipped.
- Bad, because Babel comes back into a build that doesn't need it otherwise. Builds take about 3 seconds longer.

### C. React Compiler in Rust

- Good, because it needs one package and one option, and adds about 0.2 seconds to a build.
- Bad, because it's experimental and under active development, according to the docs of both Oxc and the React plugin.
- Bad, because the package version has to stay in the range that the React plugin accepts.

## More Information

Sources read on 2026-12-20:

- React's docs: [Introduction](https://react.dev/learn/react-compiler/introduction),
  [Installation](https://react.dev/learn/react-compiler/installation),
  [Debugging](https://react.dev/learn/react-compiler/debugging) and the lint rule
  [incompatible-library](https://react.dev/reference/eslint-plugin-react-hooks/lints/incompatible-library)
- The README of `@vitejs/plugin-react` 6.3.1, in `node_modules`
- Oxc's docs: [React Compiler](https://oxc.rs/docs/guide/usage/transformer/react-compiler.html)
- `npm view` for the versions and the peer dependencies

Not verified:

- The speed on a phone, or in a browser other than Chromium.
- B's speed wasn't measured separately, because its files are the same as C's.
- The development server's speed with the compiler.

Related records:

- [ADR 00001](00001-react-build-tool.md) chose Vite.
- [ADR 00008](00008-auth-and-token-storage.md) describes where the token and the name are kept.
- [ADR 00015](00015-form-library.md) notes that React Hook Form's `watch` can show old values with the compiler. The app doesn't
  use `watch`, and the tests of both forms pass. It has a note about this decision.
