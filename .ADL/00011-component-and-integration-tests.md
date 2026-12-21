---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-19 # when the record was last updated
decision-makers: pawel
---

# 00011. How to run component and integration tests

## Context and Problem Statement

[ADR 00001](00001-react-build-tool.md) chose Vitest as the test runner and left "the testing strategy and its tools"
to their own record. There's still no test setup: no test script, no test environment and no fake API. It's needed now
because the next change, splitting `Button` into `Button` and `IconButton` with a Base UI tooltip, will be built
test-first. The brief's integration test needs the same setup.

Where should component and integration tests run, which tools should they use, and how is the API faked?

## Requirements

From the brief:

- An integration test: "with a filter active, edit a product so that it no longer matches the filter. Verify that it
  disappears from the filtered list and that, after product data is refetched, the list still shows the correct
  results."
- The README gives the npm command that runs the tests.

From the decision-maker:

- Two kinds of test (ADR 00001): **integration tests** with a fake API, covering many scenarios, and **end-to-end
  tests** of the happy paths in a real browser against the real DummyJSON. End-to-end tests get their own record.
- Work is built test-first (2026-12-17).

From earlier records:

- `npm test` runs Vitest using the Vite config, without a separate build setup (ADR 00001).
- Tests sit next to the code, and `src/testing/` holds the fake API and render helpers. Only test files may import it
  ([ADR 00002](00002-application-architecture-and-directory-structure.md), [ADR 00003](00003-architecture-linter.md)).
- The shared components use Base UI for the dialog, the toast and, planned, the tooltip
  ([ADR 00009](00009-ui-component-library.md)).

Inferred:

- A reviewer can run the tests with `npm install` and `npm test`, with no extra steps.
- Tests run on the local Node.js, v24.22.1.
- Tests check what a user can do and see, by role and name, rather than component internals.
- The fake API fails a test when the app makes a request it doesn't handle, so no test reaches the real DummyJSON.

## Open Questions

1. **Should Storybook stories also run as tests?** Storybook's Vitest addon turns every story into a test that checks it
   renders, and can fail on accessibility violations. That would replace the hand-run accessibility check used so far.
   It needs Vitest's browser mode (Playwright), and Storybook 11.0.7, one patch above the project's 11.0.6. The
   end-to-end record will bring Playwright and its browsers anyway, so it may fit better there. Now, later, or never?
   _Not answered yet. The chosen option, A, doesn't include it, so stories don't run as tests for now. The question is
   left for the end-to-end record._

## Considered Options

- A. jsdom, with Testing Library, user-event and MSW.
- B. happy-dom, with the same tools.
- C. Vitest browser mode (Playwright), with Vitest's own locators and `vitest-browser-react`, and MSW's browser worker.
- D. Both: jsdom for tests, plus Storybook stories as tests in browser mode.
- E. No component or integration tests, only end-to-end tests.

Versions from the npm registry, 2026-12-17:

| Package                       | Version | Notes                                                                                     |
| ----------------------------- | ------- | ----------------------------------------------------------------------------------------- |
| `vitest`                      | 5.1.2   | Peer `vite ^6.4.0 \|\| ^7 \|\| ^8`. Node `^22.12.0 \|\| ^24 \|\| >=26`                    |
| `jsdom`                       | 31.3.0  | Node `^22.22.2 \|\| ^24.15.0 \|\| >=26`                                                   |
| `happy-dom`                   | 21.0.4  | Node `>=20`. Last published 2026-10-20                                                    |
| `@testing-library/react`      | 16.3.3  | Peer React 18 or 19, `@testing-library/dom ^10`                                           |
| `@testing-library/dom`        | 10.4.2  |                                                                                           |
| `@testing-library/user-event` | 14.6.15 |                                                                                           |
| `@testing-library/jest-dom`   | 8.0.0   | Peer `vitest >=5 <6`                                                                      |
| `msw`                         | 3.0.11  | Node `>=22.12.0`. `vite`, `graphql` and `typescript` peers are optional                   |
| `@vitest/browser-playwright`  | 5.1.2   | With `playwright` 1.66.0                                                                  |
| `vitest-browser-react`        | 2.3.0   | Peer `vitest ^4 \|\| ^5`                                                                  |
| `@storybook/addon-vitest`     | 11.0.7  | Peer `storybook ^11.0.7`, `@vitest/browser` and `@vitest/browser-playwright` `^4 \|\| ^5` |

### Spike

Run on 2026-12-17 in a throwaway project outside the repo, with the versions above and the project's React 19.3.1,
Base UI 1.9.0 and Vite 8.4.3. The same three checks ran in each environment:

| Check                                                                           | jsdom | happy-dom | Browser mode (Edge) |
| ------------------------------------------------------------------------------- | ----- | --------- | ------------------- |
| Base UI Tooltip opens on hover                                                  | Pass  | Pass      | Pass                |
| Tooltip opens on keyboard focus, and Escape closes it                           | Pass  | Pass      | Pass                |
| AlertDialog takes focus, Escape closes it, and focus returns to the trigger     | Pass  | Pass      | Pass                |
| Same tests with the tooltip disabled (negative control)                         | Fail  | —         | Fail                |
| MSW 3 answers `fetch`, also on a repeat request, and fails an unhandled request | Pass  | —         | —                   |
| Base UI toast shows its title, and its Close button removes it                  | Pass  | —         | —                   |
| Warnings in the output                                                          | None  | None      | None                |
| `vitest run` for one project, wall-clock time, including startup                | 13 s  | 11 s      | 15 s                |

- The negative control shows the tests really check the behavior: with the tooltip turned off, the tooltip tests fail.
- Browser mode ran headless with Playwright's `channel: 'msedge'`, using the Edge already installed. Without it,
  Playwright needs a downloaded browser. The Vitest docs don't mention channels, so this was found by trying it.
- The timings are for three tests, so they mostly measure startup. They say nothing about a large suite.
- Base UI hides a toast's Close button from screen readers until the toasts are hovered or focused
  (`'aria-hidden': !expanded && !hasFocus` in `toast/close/ToastClose.js`). That's by design, not a jsdom gap. A test
  finds the button by role only after hovering or focusing the toasts, or with `{ hidden: true }`.

## Recommendation

**Option A: jsdom, with Testing Library, user-event, jest-dom matchers and MSW.**

- **It meets every requirement with the least setup.** `npm install` and `npm test` are enough. There's no browser to
  download, so a reviewer doesn't need one.
- **Base UI works in it.** The spike ran the tooltip and dialog behavior the app relies on, and the tests failed when
  the behavior was removed.
- **The brief's integration test is about data, not layout.** Filtering, the local edits and the refetch run the same in
  jsdom. MSW answers the app's real `fetch` calls, so the test goes through the real data layer.
- **Testing Library is the common choice,** with documentation and examples for React 19, and its queries by role and
  name match how the app is meant to be used.

What jsdom can't check is layout: CSS, sizes, and what the `md:` breakpoint shows or hides. Those are covered by the
Storybook checks now, and by the end-to-end tests later.

Proposed setup:

- `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event`,
  `@testing-library/jest-dom` and `msw`, as exact dev dependencies.
- A `test` block in `vite.config.ts`, with `environment: 'jsdom'` and a setup file in `src/testing/`. The setup file adds
  the matchers and starts the fake API with `onUnhandledFrame: 'error'`.
- `src/testing/` holds the MSW handlers and a `render` helper with the app's providers.
- `npm test` runs `vitest`, and the README says so.
- `engines.node` becomes `^22.22.2 || ^24.15.0 || >=26`, to cover jsdom 31.

Why not the others:

- **B (happy-dom)** passed the same checks and was a little faster. But the speed difference was startup time, and
  jsdom is more widely used, so problems are easier to look up.
- **C (browser mode)** is the most realistic, and it can check layout. But every reviewer needs a browser for Playwright,
  either a download or a matching installed one, and Vitest's own locators replace Testing Library. The end-to-end tests
  will already run in a real browser.
- **D** adds browser mode for stories on top of A. It's worth doing, but it's a separate step (Open Question 1).
- **E** doesn't meet the brief, which asks for an integration test.

## Decision Outcome

Chosen option: "A. jsdom, with Testing Library, user-event and MSW" (decided 2026-12-17), because `npm install` and
`npm test` are enough, Base UI works in jsdom, and the brief's integration test is about data, not layout.

The decision-maker accepted this record on 2026-12-19, with the setup and tests in place.

### Consequences

- Good, because a reviewer runs the tests with `npm install` and `npm test`, with no browser download.
- Good, because components and the brief's integration test can be built test-first, through the app's real `fetch`
  calls, against a fake API that fails on any request it doesn't handle.
- Good, because Testing Library's queries by role and name also check that controls have accessible names.
- Bad, because tests can't check layout, CSS or breakpoints, such as the table on desktop and cards on phones. Storybook
  and the end-to-end tests have to cover those.
- Bad, because a test of a toast's Close button must hover or focus the toasts first, or query with `{ hidden: true }`,
  because Base UI hides it from screen readers until then.
- Neutral, because `engines.node` changes to `^22.22.2 || ^24.15.0 || >=26`, to cover jsdom 31.
- Neutral, because the hand-run Storybook accessibility check stays manual (Open Question 1).

### Confirmation

- `package.json` lists `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event`,
  `@testing-library/jest-dom` and `msw` as exact dev dependencies, and `npm test` runs `vitest`.
- `vite.config.ts` has a `test` block with `environment: 'jsdom'` and a setup file in `src/testing/`. The setup file
  adds the matchers and starts the fake API with `onUnhandledFrame: 'error'`.
- A test that makes a request with no fake response fails.
- `npm test` passes on a fresh clone after `npm install`, with no other step.
- The README gives `npm test` as the command that runs the tests.

> Note (2026-12-21): the fake DummyJSON (`src/testing/fake-dummyjson.ts`) is one MSW handler, `fake.handler`, which a
> test installs with `server.use`. The unit tests of the API client, the login form and the session expiry check the
> `fetch` call itself, such as its body or how many were made, so they replace `fetch` with a `vi.fn` mock instead.

## Pros and Cons of the Options

### A. jsdom, with Testing Library, user-event and MSW

- Good, because `npm install` and `npm test` are enough, with no browser download.
- Good, because the spike passed the Base UI tooltip and dialog checks, and failed the negative control.
- Good, because Testing Library is widely used and documented for React.
- Good, because MSW intercepts the app's real `fetch`, and can fail on any request it doesn't handle.
- Bad, because it simulates a browser. The Vitest docs warn that this "may result in some discrepancies", and it can't
  check layout or CSS.
- Neutral, because jsdom 31 needs Node 24.15 or later on the 24 line, so `engines.node` changes.

### B. happy-dom, with the same tools

- Good, because it passed the same checks, and started a little faster in the spike.
- Bad, because it's less widely used than jsdom, so there's less help when something behaves differently.
- Bad, because it also can't check layout or CSS.

### C. Vitest browser mode

- Good, because tests run in a real browser, so CSS, layout and focus behave as they do for users.
- Good, because the same setup can later run Storybook stories as tests.
- Bad, because Playwright needs a browser. A reviewer either downloads one or has a matching browser installed.
- Bad, because Vitest recommends its own locators and user events instead of Testing Library and user-event, which
  "simulates events". So the tests use less common APIs.
- Bad, because MSW needs its browser worker, set up per test with a Vitest fixture, instead of a single setup file.

### D. jsdom, plus Storybook stories as tests

- Good, because the hand-run accessibility check becomes automatic, and can fail on violations.
- Bad, because there are two environments, two kinds of test and a browser download.

### E. Only end-to-end tests

- Good, because there's less to set up now.
- Bad, because the brief's integration test needs a fake API and many scenarios, which end-to-end tests against the real
  DummyJSON can't give.

## More Information

Sources read (2026-12-17):

- npm registry data (`npm view`) for every package in the table above.
- [Vitest: Browser Mode](https://vitest.dev/guide/browser/) and [Why Browser Mode](https://vitest.dev/guide/browser/why)
  (docs v5.1.2). They say jsdom and happy-dom "only simulate a browser environment", list a provider as required, and
  advise against using user-event directly in browser mode.
- [Storybook: Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon) and
  [Accessibility tests](https://storybook.js.org/docs/writing-tests/accessibility-testing) (version 11). The addon
  defaults to browser mode with Playwright's Chromium. Accessibility violations fail a test when
  `parameters.a11y.test` is `'error'`.
- MSW: [Node.js integration](https://mswjs.io/docs/integrations/node),
  [Browser integration](https://mswjs.io/docs/integrations/browser),
  [Vitest Browser Mode](https://mswjs.io/guides/integrations/vitest),
  [Storybook](https://mswjs.io/guides/integrations/storybook) and
  [Migrating to 3.x](https://mswjs.io/docs/migrations/2.x-to-3.x). Version 3 needs Node 22, moves `http` and
  `HttpResponse` to `msw/http`, and renames `onUnhandledRequest` to `onUnhandledFrame`.
- [Base UI: Tooltip](https://base-ui.com/react/components/tooltip). Tooltips are "disabled on touch devices", which is
  why the tests use mouse hover and keyboard focus.
- The spike above.

Not verified:

- How the suites compare in speed once there are many tests.
- Base UI's toast in happy-dom and browser mode. Only jsdom was tried.
- Browser mode with a downloaded Playwright browser, or on another machine.

Related records: [ADR 00001](00001-react-build-tool.md) (Vitest), [ADR 00002](00002-application-architecture-and-directory-structure.md)
(`src/testing/`), [ADR 00009](00009-ui-component-library.md) (Base UI). End-to-end tests will get their own record.
