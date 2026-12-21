# Architecture Decision Log

This folder records the architecture decisions made in this repository. Each Architecture Decision Record (ADR)
captures one decision: why it was needed, what was considered, what was chosen, and what follows from it.

Use the `/adr <topic>` skill to create a record, or copy [template.md](template.md) by hand.

## Conventions

The format is based on [MADR 4.0.0](https://adr.github.io/madr/), with the lifecycle from
[Michael Nygard's original post](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions).
This log differs from MADR in a few deliberate ways:

- Records live in `.ADL/` rather than `docs/decisions/`.
- Filenames use five digits: `NNNNN-title-with-dashes.md`.
- There are two extra sections. `Open Questions` tracks unknowns, and `Recommendation` keeps advice separate from the
  decision that was actually made.

### Statuses

| Status                    | Meaning                                      |
| ------------------------- | -------------------------------------------- |
| `proposed`                | Written up and waiting for a decision        |
| `accepted`                | Decided and in force                         |
| `rejected`                | Considered and turned down                   |
| `deprecated`              | No longer applies, with nothing replacing it |
| `superseded by ADR-NNNNN` | Replaced by a newer record                   |

### Rules

- Numbers are sequential and are never reused.
- A record's decision-maker makes the decision. A recommendation doesn't count as one.
- To change an accepted decision, write a new record and mark the old one as superseded. Keep the old one, because it's
  still useful to know what was decided and why.

## Records

| ADR                                                                | Title                                                                                 | Status   | Date       |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | -------- | ---------- |
| [00001](00001-react-build-tool.md)                                 | Use Vite with the React + TypeScript template as the build tool                       | accepted | 2026-12-14 |
| [00002](00002-application-architecture-and-directory-structure.md) | Use feature folders, following Bulletproof React, as the application architecture     | accepted | 2026-12-15 |
| [00003](00003-architecture-linter.md)                              | Use eslint-plugin-boundaries to enforce the import rules                              | accepted | 2026-12-15 |
| [00004](00004-routing-library.md)                                  | Use React Router in data mode for routing                                             | accepted | 2026-12-15 |
| [00005](00005-api-client.md)                                       | Use native fetch with a handwritten API client                                        | accepted | 2026-12-16 |
| [00006](00006-validation-library.md)                               | Use Zod to validate API responses and forms                                           | accepted | 2026-12-16 |
| [00007](00007-data-layer.md)                                       | Use TanStack Query, server pages where possible, and a Zustand store of local changes | accepted | 2026-12-19 |
| [00008](00008-auth-and-token-storage.md)                           | Keep the access token in sessionStorage, with no refresh token                        | accepted | 2026-12-18 |
| [00009](00009-ui-component-library.md)                             | Which UI component library and component documentation tool to use                    | accepted | 2026-12-19 |
| [00010](00010-icons.md)                                            | Import icons through one re-export module, under the Figma names                      | accepted | 2026-12-17 |
| [00011](00011-component-and-integration-tests.md)                  | How to run component and integration tests                                            | accepted | 2026-12-19 |
| [00012](00012-text-styles.md)                                      | How to apply text styles in code                                                      | accepted | 2026-12-18 |
| [00013](00013-router-free-ui-links.md)                             | How link components in `components/ui` navigate without importing React Router        | accepted | 2026-12-18 |
| [00014](00014-config-driven-table.md)                              | How tables are built: a hand-written, config-driven `Table` in `components/ui`        | accepted | 2026-12-19 |
| [00015](00015-form-library.md)                                     | Use React Hook Form with Zod for forms                                                | accepted | 2026-12-19 |
| [00016](00016-product-form-navigation-state.md)                    | Where a product form keeps its way back to the list and the typed values              | accepted | 2026-12-20 |
| [00017](00017-react-compiler.md)                                   | Use React Compiler, in its stable Babel version                                       | accepted | 2026-12-20 |
| [00018](00018-list-requests-select-fields.md)                      | Ask DummyJSON for only the list's fields with `select`                                | accepted | 2026-12-21 |
