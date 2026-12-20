# Error and loading screens design

Approved on 2026-12-20. The user chose where the error shows (†). The rest was proposed and approved together with it, apart
from the items marked ‡, which were settled while writing this document.

## Why

The assignment asks for clear loading and error states. Two screens still have no styling: the one that shows while the first
page's code loads, and the one for a page that crashes or whose code doesn't load. The error screen also replaces the whole
app. The header and the open toasts disappear, such as a failed save's "Try again", and the only way on is a reload, which
loses this session's local changes.

## Goals

- Both screens look like the rest of the app.
- When a page fails, the header and the toasts stay, and the logo leads back to the list without a reload. †
- The code matches Figma.

## Not included

- The error states inside a page, such as "Could not load the products". They're built already.
- Showing the technical error, or sending it to a monitoring service.
- A loading bar between pages. The old page stays until the next one is ready, as today.
- A tab title of their own. It stays "Product Catalog", as the 404 page's design says.
- New packages, and changes to `EmptyState`, `Logo` or `Button`.

## The screens

```text
PAGE ERROR, in the app's frame          ERROR SCREEN              LOADING SCREEN
┌────────────────────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐
│ [PC] Product Catalog    [Sign out] │  │                     │  │                     │
├────────────────────────────────────┤  │          ⚠          │  │ [PC] Product Catalog│
│                 ⚠                  │  │ Something went wrong│  │     ◌ Loading…      │
│        Something went wrong        │  │  Reloading usually… │  │                     │
│ Reloading usually helps, but …     │  │  [Reload the page]  │  │                     │
│         [Reload the page]          │  │                     │  │                     │
└────────────────────────────────────┘  └─────────────────────┘  └─────────────────────┘
```

| Component       | When                                                            | Layout                                                    |
| --------------- | --------------------------------------------------------------- | --------------------------------------------------------- |
| `PageError`     | A page inside `AppLayout` crashes, or its code doesn't load     | `EmptyState` in `AppLayout`'s `<main>`, like the 404 page |
| `ErrorScreen`   | The same for the login page, or when the frame itself crashes   | `PageError` in the middle of the window, with no header   |
| `LoadingScreen` | The app has started, and the first page's code is still loading | The logo above the message, in the middle of the window   |

The layout is the same at every width. `LoadingScreen` has no header, because the login page may be what's loading.

### Text

| Where   | Text                                                                         |
| ------- | ---------------------------------------------------------------------------- |
| Heading | Something went wrong (the page's `h1`)                                       |
| Text    | Reloading usually helps, but changes made in this session will be lost.      |
| Button  | Reload the page (the main button, because it's the only one on the screen ‡) |
| Loading | Loading…                                                                     |

### Focus and screen readers

- The error is an alert, so a screen reader reads it when it appears. Focus doesn't move. ‡
- "Loading…" is a status message. The spinner is decoration, and stands still for people who prefer less motion.

## Approaches

1. **The error in the app's frame, with a full-screen fallback (chosen).** † One more error boundary in the router. The
   session's changes survive, because leaving the failed page needs no reload.
2. **Style the full-screen version only.** Less code, but a reload stays the only way on.
