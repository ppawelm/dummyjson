---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-18 # when the record was last updated
decision-makers: pawel
---

# 00013. How link components in `components/ui` navigate without importing React Router

> **Note (2026-12-18):** `LinkButton` is renamed `ButtonLink` (`components/ui/button-link/button-link.tsx`). The last
> word of a component's name now says which element it renders: `Button` and `IconButton` render `<button>`, and
> `TextLink` and `ButtonLink` render `<a>`. Where this record says `LinkButton`, read `ButtonLink`. The decision doesn't
> change.

## Context and Problem Statement

A `TextLink` component is being added to `components/ui`, for links in text, titles and tables: the product card
title, the table row title and the page header's back link. `LinkButton` is already there. Today it imports `Link` from
`react-router` (`src/components/ui/link-button/link-button.tsx:1`), and `TextLink` would have to do the same. The
decision-maker would like `components/ui` to stay free of the router, so it depends only on React, Base UI and styling.
How should these link components do client-side navigation without importing React Router?

## Requirements

- `components/ui` doesn't import `react-router`, and lint enforces it, like the other import rules (ADR 00003).
- A link is a real `<a href>`, so it can be opened in a new tab with middle-click or Ctrl+click, its address can be
  copied, and screen readers announce it as a link. A `<button>` that navigates isn't acceptable.
- Clicking a link still navigates on the client, without a full page reload.
- Features use `TextLink` and `LinkButton` and don't write link classes themselves.
- _Inferred:_ link components work in Storybook and in component tests without a router, or with a single setup step.
- _Inferred:_ call sites stay short. This page has many links, and the products feature has three link types.
- _Inferred:_ no link uses a router-only option today. A search of `src/` (2026-12-17) found no `state`, `replace`,
  `prefetch`, `reloadDocument`, `relative` or `viewTransition` on any `Link`, `NavLink` or `LinkButton`. Every `to` is a
  string, often from `generatePath`.

## Open Questions

1. **Scope of the rule.** `components/layouts` imports the router too: `Link` in `app-header.tsx` and `page-header.tsx`,
   and `NavLink` in `app-shell.tsx`. Should the rule cover only `components/ui`, or all of `components/`? Recommended:
   `components/ui` only. The layouts are this app's frame and know its routes, and `NavLink`'s active state needs the
   router anyway. The page header's back link would still use `TextLink`, through whichever option is chosen.

    **Answer (2026-12-17): `components/ui` only.** `components/layouts` may keep importing the router.

2. **Prop name for the address.** `href`, as on `<a>`, or `to`, as in React Router? Recommended: `href`, because
   `components/ui` shouldn't borrow the router's vocabulary. This only matters for options B and C.

    **Answer (2026-12-17): `href`.** Under C, `app/`'s adapter passes it to React Router's `Link` as `to`.

## Considered Options

- **A. A `render` prop on each link.** `TextLink` and `LinkButton` use Base UI's `useRender` with `defaultTagName: 'a'`.
  The caller passes the router's link: `<TextLink render={<Link to={path} />}>Apple</TextLink>`.
- **B. Router links in their own folder.** `components/ui` exports only the look (`textLinkVariants()`,
  `buttonVariants()`). A new `components/navigation/` folder holds `TextLink` and `LinkButton`, built on React Router's
  `Link`. The import rules allow the router there, in `app/`, in `features/` and in `components/layouts/`.
- **C. The app passes its link component once, through context.** `components/ui` defines a small `LinkProvider` that
  holds a link component, a plain `<a>` by default. `app/app-layout.tsx` provides an adapter that renders React Router's
  `Link` (`href` → `to`). `TextLink` and `LinkButton` render whatever the provider holds: `<TextLink href={path}>`.
- **D. Keep React Router in `components/ui`.** As today: `TextLink` and `LinkButton` import `Link` directly.

|                                          | A. `render` prop                      | B. Separate folder        | C. Context                                             | D. Router in `ui`   |
| ---------------------------------------- | ------------------------------------- | ------------------------- | ------------------------------------------------------ | ------------------- |
| `components/ui` imports the router       | No                                    | No                        | No                                                     | Yes                 |
| A call site                              | `<TextLink render={<Link to={p} />}>` | `<TextLink to={p}>`       | `<TextLink href={p}>`                                  | `<TextLink to={p}>` |
| Setup                                    | None                                  | New folder and rules      | Provider in the app, tests and Storybook               | None                |
| Router-only options (`state`, `replace`) | At the call site                      | Yes                       | Passed through untyped, or by extending the type       | Yes                 |
| If you forget something                  | No `render`: a full page reload       | Nothing to forget         | No provider: full page reloads everywhere it's missing | Nothing to forget   |
| Code we write                            | `useRender` in two components         | A folder and two wrappers | A context, an adapter, two components                  | Nothing new         |

Libraries do both A and C. Base UI's parts, already used here (ADR 00009), compose through `render`. React Aria
(`react-aria` 3.54.0) uses C: its `RouterProvider` takes the router's `navigate` and `useHref`, and its links render a
plain `<a href>`.

## Recommendation

**C, the context**, with A as a close second.

- C gives the shortest call sites, `<TextLink href={path}>`, and features don't import the router just to make a link.
  That fits the wish to keep features free of plumbing as well as of raw classes.
- The router is set up in one place, `app/app-layout.tsx`, next to the `TooltipProvider`. The test render helper and
  the Storybook preview add it once, as they already do for tooltips.
- Passing a component rather than a `navigate` function (React Aria's way) keeps React Router's own click handling:
  modifier keys, `target`, and the `download` attribute. We don't rewrite it.
- What it costs: a missing provider fails quietly, with full page reloads. A test that clicks a link in the app's
  render helper catches that. And router-only options lose their types, but none are used today.

Choose A if you prefer no hidden setup and every call site showing exactly what it renders. It's Base UI's own pattern,
at the cost of longer call sites and of the router import in every feature that has a link.

B splits one idea across two folders and adds a layer to the architecture for little gain. D doesn't meet the main
requirement.

## Decision Outcome

Chosen option: "C. The app passes its link component once, through context", the recommended option. The decision-maker
first chose B, then changed to C on 2026-12-17, because C keeps `components/ui` free of the router while giving the
shortest call sites, and features don't import the router just to make a link.

Applied with the answers above:

- **`components/ui/link-provider/link-provider.tsx`** defines:
    - `LinkProvider`, which takes a link component and passes it down;
    - `useLinkComponent()`, which returns that component;
    - the component's type: anchor props with a required `href`.

    Without a provider, the component is a plain `<a>`.

- **`TextLink` (new) and `LinkButton`** stay in `components/ui`. Each takes `href` and anchor props, and renders the
  component from `useLinkComponent()` with its own classes.
- **`app/` owns the adapter:** a component that renders React Router's `Link`, passing `href` as `to`.
  `app/app-layout.tsx` provides it, next to the `TooltipProvider`.
- **Lint:** `react-router` can't be imported under `components/ui/`. `components/layouts/` may keep importing the router
  (question 1).

> **Note (2026-12-17, during implementation):** two names in this section changed; the decision didn't.
>
> - `link-provider.tsx` exports a `ProvidedLink` component instead of a `useLinkComponent()` hook. ESLint's
>   `react-hooks/static-components` rule flags rendering a component read from a hook, so the lookup and the render sit
>   in one component, with one commented exception.
> - The provider is in `app/root-layout.tsx`, the root route's layout, not `app/app-layout.tsx`. Login and the
>   not-found page sit outside `AppLayout`, and they need client-side links too. Where this record says
>   `app-layout.tsx`, read `root-layout.tsx`.

> **Note (2026-12-20):** the not-found page is now inside `AppLayout`, for its header. The provider stays in
> `app/root-layout.tsx`, because login is still outside `AppLayout`.

### Consequences

- Good, because `components/ui` depends only on React, Base UI and styling, and lint keeps it that way.
- Good, because call sites are the shortest, `<TextLink href={path}>`, and features don't import the router to make a
  link. They still use the router for other things, such as `generatePath` for building paths.
- Good, because React Router's own `Link` still handles the clicks, so new tabs, modifier keys and `target` keep
  working.
- Good, because `components/ui` stories and tests can render links with no router: they're plain `<a>` elements.
- Bad, because the link's behavior depends on a provider you can't see at the call site. Without one, links still work,
  but they reload the whole page and nothing reports an error.
- Bad, because router-only options such as `state` or `replace` aren't typed on `TextLink` or `LinkButton`. None are
  used today. If one is needed, the link props type gets extended, or that one place uses React Router's `Link`
  directly from a feature.
- Bad, because the test render helper and the Storybook preview each need the provider and a router to test real
  navigation. Their adapter is a copy of the one in `app/`, because `src/testing/` and `.storybook/` can't import
  from `app/`.

    > **Note (2026-12-17, after acceptance):** this is wrong. `eslint.boundaries.js` lets `src/testing/` import
    > anything, and its rules don't cover `.storybook/`. Both reuse the adapter from `app/`, so there's no copy. They
    > still need the provider and a router to test real navigation.

- Neutral, because ADR 00003's rules table doesn't list the new `react-router` restriction. It gets a dated note that
  points here.

### Confirmation

- `npm run lint` fails for a `react-router` import in a file under `components/ui/`. This is checked once with a
  throwaway file, then removed.
- `grep -rn "react-router" src/components/ui` finds nothing, stories included.
- Component tests for `TextLink` and `LinkButton`:
    - with no provider, each is one `<a>` with the right `href`, its classes and the caller's `className`;
    - with the provider and a memory router, clicking the link changes the router's location.
- The product card and table row titles, and the page header's back link, are links to the right pages in their tests.
- A test renders a link inside `app/`'s real provider and checks that a click navigates on the client. It fails if
  `app-layout.tsx` loses the provider.

## Pros and Cons of the Options

### A. A `render` prop on each link

- Good, because it's Base UI's documented way to compose with your own components, and the parts already used here work
  the same way. The props, `className` and refs are merged onto one element, so there's no wrapper.
- Good, because each call site shows exactly what it renders, with no setup anywhere.
- Good, because router-only options are typed, since they're written on the router's `Link`.
- Bad, because every call site is longer, and every feature with a link imports the router.
- Bad, because forgetting `render` gives a working `<a href>` that reloads the whole page. Lint can't easily catch it.

### B. Router links in their own folder

- Good, because call sites stay short and fully typed.
- Neutral, because `components/ui` keeps only the look, as class functions.
- Bad, because one idea, a link, lives in two folders, and the architecture gains a layer that needs its own rules.
- Bad, because `LinkButton` moves out of `components/ui`, and it's the only button-like component there that does.

### C. The app passes its link component once, through context

- Good, because call sites are the shortest, and features don't import the router to make a link.
- Good, because the router is set up once, in `app/`, which already owns the router (ADR 00004).
- Good, because React Router's `Link` still handles the clicks, so new-tab and modifier-key behavior stay correct.
- Good, because it's an established pattern: React Aria's `RouterProvider` does the same job.
- Bad, because the link's behavior depends on a provider you can't see at the call site, and a missing provider means
  full page reloads without an error.
- Bad, because router-only options aren't typed unless we extend the props, as React Aria does through a `RouterConfig`
  type.

### D. Keep React Router in `components/ui`

- Good, because there's nothing new to build, and `LinkButton` already works this way.
- Bad, because `components/ui` depends on the router, which is what this record is trying to avoid.

## More Information

Sources read on 2026-12-17:

- Base UI 1.9.0 (installed, and the latest on npm), `useRender`: https://base-ui.com/react/utils/use-render and the
  composition handbook, https://base-ui.com/react/handbook/composition. Props are merged onto a single element:
  `className` strings are joined, event handlers are chained, and all refs are kept. The custom component "must forward
  the ref, and spread all the received props on its underlying DOM node." Neither page shows a router `Link` example.
- React Router 8.5.4 (installed; 8.5.5 is the latest), `Link`: https://reactrouter.com/api/components/Link. It's "a
  progressively enhanced `<a href>` wrapper". The page doesn't say whether it forwards `ref`. The installed types do:
  `ForwardRefExoticComponent<LinkProps & RefAttributes<HTMLAnchorElement>>`
  (`node_modules/react-router/dist/development/lib/dom/lib.d.ts:984`). `useLinkClickHandler` and `useHref`:
  https://reactrouter.com/api/hooks/useLinkClickHandler and https://reactrouter.com/api/hooks/useHref.
- React Aria 3.54.0 (`npm pack react-aria`, read without installing), `dist/types/src/utils/openLink.d.ts`.
  `RouterProvider` takes `navigate(path, routerOptions)` and an optional `useHref`. Its `shouldClientNavigate`
  navigates on the client only when the link has no `target` or `_self`, has the same origin, has no `download`
  attribute, and Meta or Ctrl isn't held. The routing docs page (https://react-spectrum.adobe.com/react-aria/routing)
  now redirects to a 404, so the `RouterConfig` typing wasn't read.

Couldn't verify: React Aria's current routing docs, and how its `RouterConfig` type augmentation works today.

Related records: ADR 00002 (folders), ADR 00003 (import rules), ADR 00004 (React Router), ADR 00009 (Base UI).
