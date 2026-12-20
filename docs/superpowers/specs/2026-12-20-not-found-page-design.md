# 404 page design

Approved on 2026-12-20. The user decided the points marked †. Items marked ‡ were settled while
writing this document and haven't been discussed. The rest was proposed in the conversation, or comes from the sketch.

## Why

The assignment asks for "a friendly 404 page for unknown routes". Today an unknown address shows plain text without styling
and without the app's header, also for someone who is signed in. `EmptyState` already has a "Page not found" version in Figma
and Storybook, but the page doesn't use it.

## Goals

- An unknown address shows a friendly page that looks like the rest of the app and has one way forward.
- The header is the same as on the other pages: with the name and "Sign out" for someone signed in, without them otherwise.
- Every page has its own browser tab title. †
- The code matches the Figma screens.

## Not included

- The price tag from the sketch. †
- The error screen and the loading screen. They stay unstyled.
- Moving focus after a page change. It's a decision for the whole app, as in the product form design.
- "Product not found". `/products/9999/edit` is a known route with its own message.
- Changes to `EmptyState` or `AppHeader`, new packages, and a tab title that names the product.

## Current state

| In the sketch                        | Component            | Gap                                                                       |
| ------------------------------------ | -------------------- | ------------------------------------------------------------------------- |
| Header, the user only when signed in | `AppHeader`          | The route is outside `AppLayout`, and `AppLayout` always shows "Sign out" |
| "404" in a price tag                 | `EmptyState`, `code` | No price tag. The component has "404" in a plain box                      |
| Heading and text                     | `EmptyState`         | The component has the first sentence only. The route has a different text |
| "Go to products"                     | `ButtonLink`         | Full width on phones in the sketch, as wide as its text in the component  |
| Tab title "Page not found"           | none                 | Every tab says "Product Catalog", from `index.html`                       |

Outdated: the Figma note above `EmptyState` says "Only the 404 is drawn in the sketches", but the sketch of the product
details mentions "Product not found" too. ADR 00013 and `CLAUDE.md` describe today's 404 page.

## The page

```text
DESKTOP, signed in                                  PHONE, signed out
┌──────────────────────────────────────────────┐    ┌──────────────────────────┐
│ [PC] Product Catalog      ☺ Emily [Sign out] │    │ [PC] Product Catalog     │
├──────────────────────────────────────────────┤    ├──────────────────────────┤
│                     404                      │    │           404            │
│                Page not found                │    │      Page not found      │
│     We checked every shelf, but there is     │    │ We checked every shelf,… │
│         nothing at this address.             │    │     [Go to products]     │
│              [Go to products]                │    │                          │
└──────────────────────────────────────────────┘    └──────────────────────────┘
```

`EmptyState` stands in `AppLayout`'s `<main>`, centered horizontally, with no border around it. The space above it is the
padding of `<main>` (16 px, or 24 px from 768 px) plus its own 24 px. There is one layout for every width.

### Text

| Where   | Text                                                          |
| ------- | ------------------------------------------------------------- |
| Code    | 404                                                           |
| Heading | Page not found (the page's `h1`)                              |
| Text †  | We checked every shelf, but there is nothing at this address. |
| Button  | Go to products (a link to `/`, as wide as its text †)         |

### Tab titles

Each one ends with " · Product Catalog". The error screen and the time before the first page has loaded keep "Product Catalog".

| Page                                          | Starts with     |
| --------------------------------------------- | --------------- |
| Unknown address                               | Page not found  |
| `/login`                                      | Sign in         |
| `/`                                           | Products        |
| `/products/new`                               | New product     |
| `/products/:id/edit`, in every state ‡        | Edit product    |
| `/products/:id`, which is still a placeholder | Product details |

### States

| State      | What shows                                                         | Where focus goes                 |
| ---------- | ------------------------------------------------------------------ | -------------------------------- |
| Signed in  | The page, with the name (from 768 px) and "Sign out" in the header | Doesn't move when the page opens |
| Signed out | The page, with only the logo in the header                         | Doesn't move when the page opens |

- There is no loading or error state, because the page needs no data.
- The address stays as typed.
- "Go to products" opens the list. Someone signed out gets the login page first, and then the list.
- "Sign out" works as on every page: it opens the login page. ‡
- A screen reader hears the tab title, then "404", the heading, the text and the link. The page isn't an alert, because
  nothing happened while it was open. ‡

## Changes in the code

- **`router.tsx`:** `AppLayout` holds two groups: the product pages, behind `requireLogin`, and the unknown addresses, with
  no login check.
- **`AppLayout`:** gives the header "Sign out" only when there is an access token.
- **`routes/not-found.tsx`:** shows `EmptyState` inside `AppLayout`, so it loses its own `<main>`.
- **`PageTitle`, new in `src/app`:** takes `title` and renders React's `<title>`. React puts it before the one in
  `index.html`, so it wins, and removes it with the page. Each route renders one. ‡

Figma needs no new component. Tab titles aren't components, so Figma names them in the page's notes.

## The Figma page

"Not found (draft)", for a reader who hasn't seen the repo:

1. **Introduction**
2. **Sketch:** an unedited copy of `52:2`
3. **Changed since the sketch:** no price tag, one sentence, the button's width, "Sign out" and "Emily" instead of "Log out"
   and "emilys"
4. **Main decisions:** the shared header, one action, no login needed, the tab titles
5. **Screens:** signed in and signed out, each at 1280 and 390 px, with notes on focus and screen readers

## Approaches

**Where the header comes from**

1. **Share `AppLayout` (chosen).** † The header stays in place between pages, and there is one sign-out. It moves the login
   check in the router, so the tests must show that each product page still needs a login.
2. **The page draws its own header.** The router stays as it is, but the page repeats the sign-out logic and the layout.
3. **Put the page behind the login check.** Dropped: people would sign in only to learn that the page doesn't exist.

**The tab titles**

1. **React's `<title>` in a small component (chosen).** ‡ No effect and no cleanup to write.
2. **Setting `document.title` in an effect.** It works too, with more code.
3. **A title on each route in the router.** It keeps the titles in one place, but needs code that reads the matched routes.
