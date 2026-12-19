# Example: the login page

How the login page was built on 2026-12-19. Its documents are the models for the next page:

- [Design](../../../docs/superpowers/specs/2026-12-19-login-page-design.md)
- [Plan](../../../docs/superpowers/plans/2026-12-19-login-page.md), 11 tasks
- [Figma page](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=166-2)

## Stage 1: Map and ask

The map showed that the code worked but used none of our components. It found these gaps:

- no `Logo` component: it was drawn inside `AppHeader`
- `Card` had only 16 px padding
- Figma had no pending button at phone size, no "invalid and focused" input and no focused alert
- the form itself wasn't in Figma and had no stories

The questions, asked one at a time, and the answers:

| Question                     | Answer                                                              |
| ---------------------------- | ------------------------------------------------------------------- |
| Order of work                | Figma, then missing components, then the page                       |
| "Log in" or "Sign in"        | "Sign in" and "Sign out", in the whole app                          |
| Logo                         | A shared component                                                  |
| Card padding                 | A `padding` option, with the spacing scale extended to 48 and 64 px |
| Demo login                   | In an info alert, and the fields start empty                        |
| Rejected login               | Our own text. Other failures keep the app's message                 |
| Place and focus of the error | Above the fields, and it takes focus                                |
| Messages for empty fields    | "Enter your username." and "Enter your password.", without stars    |
| Expired session              | A warning alert                                                     |
| States and sizes             | All 6 states, at desktop and phone size                             |
| The form in Figma            | Its own component, with stories                                     |
| The sketch                   | Copied as it is, with a list of changes                             |
| Who the Figma page is for    | Also the people reviewing the assignment                            |

## Stages 2 to 4: tasks and commits

| Stage | Task                                                        | Commit               |
| ----- | ----------------------------------------------------------- | -------------------- |
| 2     | 1. Spacing steps, `Logo`, `Card` padding, pending `Button`  | Figma only           |
| 2     | 2. Focus states for `Input` and `Alert`                     | Figma only           |
| 2     | 3. `App header` with `Logo`, outdated notes                 | Figma only           |
| 2     | 4. `Login form`, 6 states in 2 sizes                        | Figma only           |
| 2     | 5. The page "Login (draft)" with 12 screens                 | Figma only           |
| 3     | The design and the plan                                     | `e2dd4b9`            |
| 3     | 6. `Logo`                                                   | `0b76474`            |
| 3     | 7. `Card` padding                                           | `56186d6`            |
| 3     | 8. Wording and docs                                         | `2060df9`            |
| 4     | 9. `LoginForm`                                              | `9a9f971`            |
| 4     | 10. The route, with small tests left over from reviews      | `9dcece7`, `d75b753` |
| 4     | 11. Stories, comparison with Figma, accessibility, keyboard | `a62c661`            |
| 4     | Fixes from the final review                                 | `17407c6`, `791aa27` |

Afterwards the user asked for a form library: ADR 00015 (`e670eb2`) and the rewrite of the form (`dc0beea`).

## What the reviews found

- **Figma:** tasks 1 and 5 each needed one round of fixes. The check of the whole stage found the most: a false sentence, a
  missing difference, outdated notes on another page, and a frame that cut off a table.
- **Code:** every task passed its first review. The small findings waited in the ledger.
- **Final review:** nothing serious, but it found what no single task showed. After a successful login on a slow connection,
  the button went back to "Sign in", and a second click sent a second login.

## What the skill changes compared with this run

- Libraries are chosen before the plan.
- Stories are written together with the component, not at the end.
- The questions cover the widths between phone and desktop, and the moment after a success.
- Reviewers list the screenshots they opened.
