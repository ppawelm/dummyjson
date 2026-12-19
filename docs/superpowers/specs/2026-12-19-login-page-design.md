# Login page design

Approved on 2026-12-19. Items marked † were proposed by Claude and approved with the rest of the design. Items marked ‡
were settled while writing this document and haven't been discussed.

## Why

The login page works, but its form uses none of our UI components or color tokens, and it has no Figma design beyond the
sketch. `CLAUDE.md` requires Figma first, with a one-to-one match between Figma and code. The new Figma page is also for
the people reviewing the assignment, so it has to make sense without the repo.

## Goals

- A new Figma page with the sketch as a reference and every login state at phone and desktop size, built from our
  components.
- The missing parts exist as components in Figma, then in code.
- The login page in code matches the Figma screens.

## Not included

- Signing out on phones, which is still undecided. `AppShell`, the product pages and the 404 page stay as they are, apart
  from the "Sign out" wording.
- Prefilled fields, a button that fills in the demo login, a "remember me" option and refresh tokens.
- Changes to the sketches or the ADRs.
- Renaming code. `LoginForm`, `useLogin`, `logOut` and `/login` keep their names. ‡

## Current state

Checked on 2026-12-19. Types, lint and all 304 tests pass.

| In the sketch            | Component                         | Gap                                                                      |
| ------------------------ | --------------------------------- | ------------------------------------------------------------------------ |
| Card around the form     | `Card`                            | Only 16 px padding                                                       |
| "PC Product Catalog"     | none                              | Drawn inside `AppHeader`, in both Figma and code                         |
| Heading, subtitle        | `Text`                            | None                                                                     |
| Login error              | `Alert`, error                    | Code has a focus outline, Figma has no focused state                     |
| Username, password, Show | `Field`, `Input`, `Button` (link) | Figma has no "invalid + focus" `Input`, a state the code already reaches |
| Submit button            | `Button`, primary                 | Figma has no pending state at phone size                                 |
| The whole form           | `LoginForm`                       | Not in Figma, no stories                                                 |

## The page

```text
DESKTOP: centered card                 PHONE: no card, starts at the top
┌────────────────────────────────┐
│  [PC] Product Catalog          │     [PC] Product Catalog
│  Sign in                       │     Sign in
│  Use the demo account to look… │     Use the demo account to look…
│  ⚠ alert (only when needed)    │     ⚠ alert (only when needed)
│  Username  [                 ] │     Username  [               ]
│  Password  [            Show ] │     Password  [          Show ]
│  [          Sign in          ] │     [         Sign in         ]
│  ⓘ Demo login: emilys / emi…   │     ⓘ Demo login: emilys / emi…
└────────────────────────────────┘
```

- **Desktop, from 768 px:** a `Card` with 48 px padding, 416 px wide including its borders, so the form is 318 px wide,
  close to the sketch's 320 px. ‡ It's centered on the page.
- **Phone:** no border and no card padding, 16 px page edges.
- The page owns the card, logo, heading and subtitle. `LoginForm` owns everything from the alert down. †

### Text

| Where              | Text                                                                         |
| ------------------ | ---------------------------------------------------------------------------- |
| Heading            | Sign in                                                                      |
| Subtitle           | Use the demo account to look around.                                         |
| Fields             | Username, Password (no stars, no placeholders, empty at first)               |
| Password button    | Show, then Hide. Screen readers get "Show password" / "Hide password". †     |
| Submit button      | Sign in. While pending: Signing in…                                          |
| Demo login         | Demo login: emilys / emilyspass                                              |
| Empty fields       | Enter your username. / Enter your password.                                  |
| Rejected login     | Invalid username or password. Please try again.                              |
| Server unreachable | Could not reach the server.                                                  |
| Session expired    | Your session expired. Sign in again. Changes made in this session were lost. |

"Log out" becomes "Sign out" in Figma, the app, its tests and the README.

### States

| State              | What shows                                      | Where focus goes        |
| ------------------ | ----------------------------------------------- | ----------------------- |
| Default            | Empty fields                                    | Unchanged               |
| Pending            | Spinner and "Signing in…". Clicks do nothing    | Stays where it was      |
| Field errors       | A message under each empty field, no alert      | The first invalid field |
| Wrong login        | Error alert above the fields                    | The alert               |
| Server unreachable | Error alert above the fields                    | The alert               |
| Session expired    | Warning alert above the fields, `role="status"` | Unchanged               |

- There's one alert at a time above the fields. † Once a sign-in fails, the session warning is gone for good, so it
  doesn't come back during the next attempt. ‡
- HTTP 400 and 401 count as a rejected login. ‡ DummyJSON answers a wrong password with 400. Any other failure shows the
  message the app already has.
- Tab order: username, password, Show, Sign in. Enter submits.

## Component changes

| Component    | Change                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Spacing      | `space/2xl` = 48 px and `space/3xl` = 64 px in Figma. Tailwind already has both (`p-12`, `p-16`). Nothing uses `3xl` yet |
| `Logo`       | New in `components/ui`: the PC mark and "Product Catalog". `AppHeader` uses it, with no change in look                   |
| `Card`       | `padding`: `md` (16 px, the default) or `2xl` (48 px) †                                                                  |
| `Button`     | Figma only: pending at phone size, for every variant                                                                     |
| `Input`      | Figma only: "invalid + focus" at both sizes                                                                              |
| `Alert`      | Figma only: error with focus ‡                                                                                           |
| `AppHeader`  | Uses `Logo`, says "Sign out"                                                                                             |
| `Login form` | New in Figma, on "Components · Auth parts (draft)": 6 states × 2 sizes. Stories carry the same state names               |

## The Figma page

"Login (draft)", from top to bottom:

1. **Introduction:** what the page is for and what the app is.
2. **Sketch:** an unedited copy of [node 4:2](https://www.figma.com/design/RzpYL4s3ZIFirMr1mCqTjc?node-id=4-2).
3. **Changed since the sketch:** each difference and why. This covers the decided token storage (ADR 00008), no stars,
   the field messages, empty fields, the blue demo alert, the button that keeps focus while pending, and the two states
   the sketch doesn't have.
4. **Main decisions:** the reasons for the wording, the alert's position and focus, our own error text, and the warning.
5. **Screens:** 6 states, each at 1280 px and 390 px †, with its name and notes on focus and screen readers.

"The component library is still undecided" is removed from the component pages. †

## Approaches

- **Components first, then screens (chosen).** The 12 screens are instances, so a later change is made once.
- **Screens first, components extracted later.** Something to look at sooner, but the screens would be built twice.
- **Capture the current page into Figma.** Fast, but it copies the styling we're replacing.

## Order

Figma, then shared components in code, then the login page in code. Each stage ends with the user's approval.
