# Card, TextLink and TableCell: design

Short design. The decision-maker approved it on 2026-12-17 ("accept it and implement"), after reviewing the Figma
components and accepting ADR 00013.

## Intent

Product components repeat design decisions as raw Tailwind classes: the card surface, three different link styles, and
table cell padding. These become components in `components/ui`, so features stop writing colors, borders, focus rings
and padding. Figma is done first: Card and Text link on the Basics page, Table cell on Page parts, and Product card,
Product table row and Page header rebuilt from them.

## Goals

> **Note (2026-12-17, during implementation):** `ProvidedLink` replaced `useLinkComponent()`, and the provider is in
> `app/root-layout.tsx`, not `app-layout.tsx`. See the note in ADR 00013.

1. **`LinkProvider`** (`components/ui/link-provider/link-provider.tsx`), as ADR 00013 decides:
    - `LinkProvider` takes `component`, and `useLinkComponent()` returns it;
    - the type is `LinkComponent`: anchor props with a required `href`;
    - with no provider, the link is a plain `<a>`.
2. **`app/router-link.tsx`:** a `RouterLink` adapter that renders React Router's `Link` with `to={href}`.
    - `app-layout.tsx` provides it.
    - So do the test render helper and the Storybook preview. They import it from `app/`, which the boundaries rules
      allow for `src/testing`, and `.storybook/` isn't covered by them.
3. **`TextLink`** (`components/ui/text-link/text-link.tsx`):
    - it takes `href` and anchor props;
    - its classes are `rounded-sm underline decoration-input underline-offset-4 hover:decoration-foreground`, plus the
      focus ring `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`;
    - it adds no text size, so it takes the size of where it sits.
4. **`LinkButton`** takes `href` instead of `to`, renders the provider's link component, and no longer imports
   `react-router`.
5. **`Card`** (`components/ui/card/card.tsx`):
    - it renders `rounded-xl border bg-background p-4`;
    - `tag` is `div`, `article`, `section` or `li`, and defaults to `div`;
    - it passes `className`, attributes and `ref` on.
6. **`TableCell`** (`components/ui/table-cell/table-cell.tsx`):
    - it renders a `td` with `p-2 first:pl-4 last:pr-4`, and passes `className` and attributes on;
    - `TableHeaderCell` gets the same `first:pl-4 last:pr-4`.
7. **Call sites move over:**
    - **product card:** `Card tag="article"` with `flex flex-col gap-4`, the title as a `TextLink`, and Edit as
      `LinkButton href`;
    - **product card skeleton:** `Card`;
    - **product table row and its skeleton:** `TableCell`. Only widths stay in the row, such as `w-16`. The title is a
      `TextLink`;
    - **product table:** the first header cell uses `TableHeaderCell`, and the `pr-4` override goes;
    - **page header:** the back link is a `TextLink` with `flex w-fit items-center gap-1 py-1 text-label`;
    - **stories** that use `LinkButton` switch to `href`.
8. **Lint and records:**
    - lint forbids `react-router` under `src/components/ui/**`;
    - ADR 00003 gets a dated note pointing to ADR 00013.

## Non-goals

- **Button's `link` variant keeps its own underline style for now.** Matching it to `TextLink` needs Figma first and
  the decision-maker's yes.
- **`LinkButton` keeps its `link` variant,** although nothing uses it. Removing it wasn't confirmed.
- **No layout components** (`Stack`, `Row`) and no lint rule for feature classes.
- **`components/layouts` keeps importing the router** (ADR 00013, question 1). App shell, app header and the not-found
  route are unchanged.

## Anti-goals

- A link that isn't a real `<a href>`, or that reloads the page inside the app.
- A heading that loses its level, or a title that stops linking to the product.
- A visible change other than these deliberate ones:
    - card titles gain an underline;
    - the back link's underline uses the input color and darkens on hover, instead of getting thicker;
    - the back link's focus ring gets a 2 px offset and smaller corners.

## Approaches

- **Links:** settled by ADR 00013, option C (context), chosen over a `render` prop (A), a separate router folder (B) and
  keeping the router in `components/ui` (D).
- **Table cell padding:** taken from the cell's position with `first:` and `last:`, rather than a `position` prop. It
  can't be set wrong, and the table header uses the same rule. This was the decision-maker's approved proposal.
- **Card layout:** `flex`, `gap` and the rest stay with the caller. Card owns only the surface. This matches the
  discussion about layout components.

## Constraints

- ADR 00002: each component in its own folder, with no `index.ts`.
- ADR 00003: the boundaries lint.
- ADR 00009: Base UI only in `components/ui`.
- ADR 00011: test-first, with `npm test`.
- ADR 00012: the text styles.
- ADR 00013: no router in `components/ui`.
- Merge classes with `cn` from `@/components/ui/cn/cn`.

## Done when

- Tests, lint, `tsc`, Prettier and the build pass.
- `grep -rn "react-router" src/components/ui` finds nothing.
- A test fails if the app's `RouterLink` provider is removed. It checks that a click moves the router's location.
- An accessibility scan passes, and the card, row and page header look like Figma in Edge.
