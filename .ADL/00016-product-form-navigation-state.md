---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-20 # when the record was last updated
decision-makers: pawel
---

# 00016. Where a product form keeps its way back to the list and the typed values

> **Note (2026-12-20):** the product details page leads on to the form, so a link no longer always stores the page it's
> on. A link on the list stores the list's address, as before. A link on any other page passes on the address that the
> page received.

## Context and Problem Statement

The product form has to lead back to the exact list the user came from, with its filters, sorting and page. The list keeps
those in its own URL (ADR 00004), but the form's URL, such as `/products/16/edit`, says nothing about them. ADR 00007 also
decided that a failed save shows a toast with "Try again", which reopens the form with the typed values, and the form is
gone by then. Where do the return address and the typed values live between pages?

## Requirements

- "Back to products", Cancel and a successful save lead to the exact list URL the user came from (the sketch).
- "Try again" after a failed save reopens the form with the typed values (ADR 00007).
- A form opened from a shared link has no list to return to, so it leads to `/`.
- The return address stays inside the app, so a crafted link can't send users to another site (ADR 00004).
- `components/ui` doesn't import the router (ADR 00013).
- _(inferred)_ When the session expires during a save, signing in again leads back to the form, with the typed values.
- _(inferred)_ Two tabs don't disturb each other.
- _(inferred)_ The product details page will need the same way back.

## Open Questions

1. **Should a form opened in a new tab also know its list?** With Ctrl+click, option A leads back to `/`, and option B to the
   filtered list. Recommended: no, it's a small loss.
   _Answer (2026-12-20): no, as recommended._
2. **May the next person who signs in, in the same tab, see the typed values?** With option A, the values stay with their
   history entry after signing out. Someone else can see them with Back, if "Try again" was used before, or by signing in
   after a session that expired during a save. Recommended: yes, because a product's text isn't secret and the tab is the
   same. The alternative is to keep the user's name with the values, and ignore them for anyone else.
   _Answer (2026-12-20): yes, as recommended._

## Considered Options

- **A. The history entry's state.** The app's link adapter (`RouterLink`) adds `state={{ from }}` with the current path and
  query to every link. "Try again" and the expired session pass `{ from, values }` the same way. React Router stores this in
  `history.state`.
- **B. A query parameter for the address,** such as `/products/16/edit?from=%2F%3Fcategory%3Dgroceries`, and a store for the
  values, which don't fit in a URL.
- **C. A store for both,** in memory or in `sessionStorage`: the last list URL, and the values of a failed save.

|                               | A. History state                  | B. Query parameter and store            | C. Store                                |
| ----------------------------- | --------------------------------- | --------------------------------------- | --------------------------------------- |
| Form's URL                    | Clean                             | Long, and a shared link carries filters | Clean                                   |
| After a refresh               | Kept by the browser               | Address kept, values lost               | In memory: lost. `sessionStorage`: kept |
| New tab with Ctrl+click       | Leads to `/`                      | Leads to the list                       | Leads to `/`                            |
| Two list views in one history | Each form entry has its own       | Each URL has its own                    | One value for all: the last list wins   |
| Can be set from outside       | No                                | Yes, so it has to be checked            | No                                      |
| When is it cleared?           | With its history entry            | The store's part needs a rule           | Needs a rule, for example at sign-out   |
| Call sites                    | None: the link adapter does it    | Every link to a form                    | The list page writes, the form reads    |
| Code                          | One line in the adapter, one hook | A helper for links, a hook and a store  | A store and a hook                      |

## Recommendation

**A, the history entry's state.**

- It's the only option that needs no rule for clearing: the address and the values belong to one history entry and go away
  with it.
- The form's URL stays clean, so a shared link doesn't carry someone else's filters.
- One line in `RouterLink` covers every link, also the ones on the future details page, and `components/ui` still knows
  nothing about the router.
- What it costs: a form opened in a new tab leads back to `/`. Signing out doesn't clear the typed values, so the next
  person who signs in, in the same tab, can see them (open question 2). And TypeScript sees the state as `any`, so it's
  checked with Zod when it's read. The address goes through `safeReturnPath` and has to be the list's own path, although
  nothing outside the app can set it.

Choose B if a new tab must know its list too. C is the weakest: one value for all history entries gives a wrong answer after
Back.

Some browsers save the state to disk and limit its size. A product's text is small and isn't secret, so neither matters here.

## Decision Outcome

Chosen option: "A. The history entry's state", because it needs no rule for clearing, keeps the form's URL clean, and one
line in `RouterLink` covers every link.

### Consequences

- Good, because the values of a failed save need no store and no cleanup.
- Good, because a refresh of the form keeps both the way back and the restored values.
- Bad, because the state isn't visible in the URL, so a bug report with only the URL doesn't show it.
- Bad, because a form in a new tab leads back to the unfiltered list.
- Bad, because the typed values stay with the history entry after signing out. The next person who signs in, in the same
  tab, can see them: with Back after "Try again", or by signing in after a session that expired during a save.

### Confirmation

Tests open a form from a filtered list, then check the address of "Back to products", Cancel and a save. Others check "Try
again" after a failed save, an expired session, a form without state, and a `from` that isn't the list.

## Pros and Cons of the Options

### A. The history entry's state

- Good, because it's React Router's own feature for this, and ADR 00004 already chose the router.
- Good, because nothing outside the app can set it.
- Bad, because it's untyped.
- Bad, because signing out can't clear it.

### B. A query parameter and a store

- Good, because the address can be seen, and survives in a new tab.
- Good, because the login page already works this way (`/login?from=...`).
- Bad, because the typed values still need a second place.
- Bad, because every link to a form has to build the parameter.

### C. A store

- Good, because the typed values can be large.
- Bad, because it describes the app and not the history entry, so Back and a second list view can give the wrong address.
- Bad, because it needs rules for when to forget.

## More Information

Sources read on 2026-12-20:

- React Router 8.5.4, installed: [Link](https://reactrouter.com/api/components/Link). The `state` prop "adds persistent client
  side routing state to the next location" and is built on `history.state`.
- MDN: [History.pushState](https://developer.mozilla.org/en-US/docs/Web/API/History/pushState), on saving to disk and the size
  limit.

Not verified: the exact size limit in each browser. MDN's page doesn't state it.

Related: [ADR 00004](00004-routing-library.md), [ADR 00007](00007-data-layer.md),
[ADR 00008](00008-auth-and-token-storage.md) and [ADR 00013](00013-router-free-ui-links.md).
