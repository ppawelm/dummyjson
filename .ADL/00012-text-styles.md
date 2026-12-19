---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-18 # when the record was last updated
decision-makers: pawel
---

# 00012. How to apply text styles in code

> **Note (2026-12-18):** `LinkButton` is renamed `ButtonLink`, so its name ends in the element it renders, `<a>`, like
> `TextLink` (see [ADR 00013](00013-router-free-ui-links.md)). Where this record says `LinkButton`, read `ButtonLink`.

## Context and Problem Statement

Figma defines the app's text styles in "Foundations (draft)" → Typography (updated 2026-12-17). In code, each component
writes its own Tailwind classes for them. The section title alone, `text-lg font-semibold`, is typed by hand in 4 files,
and body text was 16 px on phones in 2 places but 14 px in about 8 others. As more pages are built, the copies will
drift further. How should the app apply its text styles, so each style is defined once and matches Figma?

## Requirements

- **The styles are Figma's** (Foundations → Typography, 2026-12-17):

    | Style         | Phone                   | From 768 px        | Weight   |
    | ------------- | ----------------------- | ------------------ | -------- |
    | Page title    | 1.5rem / 2rem (24/32)   | 1.875rem / 2.25rem | semibold |
    | Section title | 1.125rem / 1.75rem      | same               | semibold |
    | Body          | 0.875rem / 1.25rem (14) | same               | regular  |
    | Label         | 0.875rem / 1.25rem      | same               | medium   |
    | Small         | 0.75rem / 1rem (12/16)  | same               | regular  |
    | Field text    | 1rem / 1.5rem (16/24)   | 0.875rem / 1.25rem | regular  |

- **Body text is 14 px on every screen. Only text inside form fields is 16 px on phones**, so iPhones don't zoom in
  (decision-maker, 2026-12-17). Field text belongs to the input, select and textarea components, not to page text.
- **Sizes are in `rem`, and the root font size is set once, at the root, to the browser's default (`100%`)**, so text
  follows the reader's font-size setting and zooming works (decision-maker, 2026-12-17). Nothing sets a font size in
  `px`.
- **How text looks and which element it is are separate choices.** The product card's title is an `<h2>`, the empty
  state picks its heading level when it renders, and dialog and toast titles are Base UI parts.
- **It has to work on elements that aren't plain tags**: a React Router `Link` (the header's app name, the page header's
  back link) and Base UI's title parts (`AlertDialog.Title`, `Toast.Title`), which take a custom element through
  `render`.
- Components live in their own folder with no `index.ts` (ADR 00002). Base UI stays inside `components/ui` (ADR 00009).
  New components are built test-first (ADR 00011).
- _Inferred:_ unstyled text should already look like body text, so a forgotten class isn't 16 px. Today the phone
  pagination's "Page 1 of 2" has no size, so it falls back to the browser's 16 px.

## Open Questions

1. **Is `tag` required, or does each variant have a default?** A required `tag` makes every heading level a choice. A
   default, such as `p` for body, is shorter to write.
2. **Which tags are allowed?** Proposed: `h1`–`h6`, `p`, `span`, `div`, `dt` and `dd`. Not `label`: `Field` already
   renders labels and needs `htmlFor`, which the other tags don't have.
3. **The empty state's large number badge** uses Figma's "Page title / Desktop" style (30 px) on every screen, but it
   isn't a page title. Should it become `page-title` (24 px on phones), or keep its own classes?
4. **Should lint stop raw text sizes** (`text-sm`, `text-lg`, `font-semibold`) outside `components/ui`? It can be added
   later if copies come back.

Answers (decision-maker, 2026-12-17):

1. **`tag` defaults to `p`.** Headings and other elements pass `tag`. (First answered "required", changed to a `p`
   default the same day.)
2. **The proposed list plus `label`:** `h1`–`h6`, `p`, `span`, `div`, `dt`, `dd` and `label`. With `label`,
   `Text` accepts `htmlFor`, so its props depend on the tag.
3. **The badge uses `page-title`:** 24 px on phones and 30 px from 768 px. Figma's empty state follows.
4. **No lint rule for now.** Add one later if hand-written sizes come back.

## Considered Options

- A. A `Text` component with `variant` and `tag` props (the decision-maker's proposal), with the styles written as
  class lists inside it
- B. Named text styles as Tailwind theme tokens (`text-body`, `text-section-title`, ...), used as classes on any
  element
- C. A and B together: the `Text` component, with each variant mapped to a theme token
- D. Separate `Text` and `Heading` components, as in Radix Themes
- E. Keep writing Tailwind classes by hand (today)

Facts the options rely on (checked 2026-12-17):

- **Tailwind 4.3.5 theme tokens can carry a whole text style.** `text-{name}` reads `--text-{name}` and its
  `--line-height`, `--letter-spacing` and `--font-weight` sub-keys (`node_modules/tailwindcss/dist/lib.js`). So
  `--text-section-title: 1.125rem` with `--text-section-title--line-height: 1.75rem` and
  `--text-section-title--font-weight: 600` makes one `text-section-title` class. The built-in sizes are already `rem`
  (`--text-sm: 0.875rem`, `node_modules/tailwindcss/theme.css`).
- **Base UI 1.9 title parts take a custom element:** `DialogTitleProps` extends `BaseUIComponentProps<'h2', …>`, whose
  `render` is `React.ReactElement | ComponentRenderFn`. The element must take a ref and pass its props on.
- **Radix Themes splits the two:** `Text` takes `as: "span" | "div" | "label" | "p"`, and `Heading` takes
  `as: "h1" | … | "h6"`. Both say `as` "is purely semantic" or "does not change the visual appearance", and both also
  have `asChild`.

## Recommendation

**C: the `Text` component you proposed, with each variant mapped to a theme token.**

- **The tokens put the styles in one place, in CSS, in `rem`.** `src/index.css` gets `--text-page-title`,
  `--text-section-title`, `--text-body`, `--text-label` and `--text-small`, under the Figma names. It also gets
  `html { font-size: 100% }` and `body` set to `text-body`.
- **`Text` gives the typed API you asked for:** `<Text variant="section-title" tag="h2">`, with `tag` required (Open
  Question 1) and taken from a fixed list (Open Question 2). Its variants are just those classes.
- **Elements that aren't plain tags use the same classes.** That's a `Link`, through `className="text-section-title"`,
  and a Base UI title, through `render={<Text … />}` or the class.
- **Why not A alone:** to style a `Link`, A would have to export its class lists as well (as `buttonVariants` is for
  `LinkButton`), which is C with the styles in TypeScript instead of CSS.
- **Why not B alone:** it doesn't make anyone choose a tag, which you wanted.
- **Why not D:** two components for one ramp, and Figma has one list of styles.
- **Why not E:** the copies have already drifted.

## Decision Outcome

Chosen option: "C. A and B together: the `Text` component, with each variant mapped to a theme token" (decided
2026-12-17), because the styles are defined once, in CSS and in `rem`, under the Figma names; `Text` keeps the `variant`
and `tag` API the decision-maker proposed; and elements that aren't plain tags use the same tokens as classes.

### Consequences

- Good, because each text style is defined once, in `src/index.css`, next to the colors, under the Figma names.
- Good, because every size is in `rem` from a `100%` root, so text follows the reader's font-size setting.
- Good, because `<Text variant tag>` keeps the element a separate choice from the look, and plain paragraphs need no
  `tag`.
- Bad, because a forgotten `tag` renders a `<p>`, so a section title can silently lose its heading. Tests and the
  accessibility check have to catch it.
- Good, because router `Link`s and Base UI titles use the same styles, as classes or through `render`.
- Good, because unstyled text is body text by default, so nothing falls back to the browser's 16 px.
- Bad, because there are two ways to apply a style, the component and the class, and nothing yet stops raw sizes such
  as `text-lg font-semibold` (Open Question 4).
- Bad, because most text in the app gets wrapped in a component, and existing components have to be moved over.
- Bad, because allowing `label` makes `Text`'s props depend on its tag (`htmlFor` only on `label`), so its types
  are more complex than one shared set of props.
- Neutral, because field text stays inside the input, select and textarea components, outside `Text`.

### Confirmation

- `src/index.css` defines `--text-page-title`, `--text-section-title`, `--text-body`, `--text-label` and
  `--text-small`, each with its line height and weight, in `rem`, matching Figma's Foundations → Typography table.
  The page title has a separate token for 768 px and up.
- `src/index.css` sets `html { font-size: 100% }`, and `body` uses the body style.
- `components/ui/text/text.tsx` exports `Text`, with `variant` and a `tag` prop that defaults to `p`, built
  test-first, with stories that match the Figma table. With no `tag` it renders a `<p>`. `tsc` rejects a tag outside
  the list, and `htmlFor` on anything but `label`.
- The empty state's number uses `page-title`, in Figma and in code.
- No `text-sm`, `text-lg`, `text-2xl`, `text-3xl`, `font-medium` or `font-semibold` remain for text styles in
  `src/`. Field text in inputs, selects and textareas is the only exception.
- No font size in `src/` is set in `px`.
- In a browser with its default font size changed from 16 px to 20 px, body text renders at 17.5 px and nothing is cut
  off.

## Pros and Cons of the Options

### A. `Text` component, styles written inside it

- Good, because one typed component names every style, the same pattern as `Button`.
- Good, because a required `tag` makes every heading level a deliberate choice.
- Bad, because a `Link` or anything else that isn't a plain tag can't use it, so the class lists also have to be
  exported, and the styles live in TypeScript, away from the other foundations in `index.css`.
- Bad, because most text in the app gets wrapped in a component.

### B. Theme tokens as classes

- Good, because each style is one class, defined once in CSS next to the colors, in `rem`.
- Good, because it works on any element, including `Link` and Base UI parts, with nothing to wrap.
- Bad, because nothing asks for an element, so a section title can end up as a `<div>`.
- Bad, because nothing stops `text-lg font-semibold` being written by hand instead (Open Question 4).

### C. `Text` component on theme tokens

- Good, because it has A's typed API and tag prop, and B's single definition in CSS.
- Good, because `Link`s and Base UI titles use the same tokens directly.
- Neutral, because there are two ways to apply a style: the component for plain text, and the class elsewhere.
- Bad, because, as with A, most text gets wrapped in a component.

### D. `Text` and `Heading`

- Good, because headings can only be `h1`–`h6`, and other text can never be a heading.
- Bad, because it's two components for one list of styles, and a heading-looking non-heading (the empty state's badge)
  doesn't fit either.

### E. Tailwind classes by hand

- Good, because there's nothing to build.
- Bad, because every style is copied, and the copies have already drifted (body was 16 px on phones in 2 places).
- Bad, because nothing links the code to the Figma names.

## More Information

- Figma: file `RzpYL4s3ZIFirMr1mCqTjc`, "Foundations (draft)" → "Section / Typography" (node `64:96`). On 2026-12-17:
    - "Draft/Body/Desktop" was renamed "Draft/Body" and "Draft/Body/Phone" was renamed "Draft/Field text/Phone";
    - every style's description now gives its `rem` size;
    - the table gained a "Size (rem)" column and a Field text row;
    - five layers outside form fields moved from the 16 px style to Body: the product card price, the confirm dialog's
      phone description, and pagination's "Page 1 of 2".
- [WCAG 2.2, Understanding 1.4.4 Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) (updated
  2026-09-06):
    - text must be resizable "up to 200 percent without loss of content or functionality";
    - user agents may offer page "zoom", "text-only resizing", and letting the user "configure a size for rendered
      text".
- [MDN: font-size](https://developer.mozilla.org/en-US/docs/Web/CSS/font-size) (modified 2026-11-12):
    - "Defining font sizes in px is not accessible, because the user cannot change the font size in some browsers";
    - `rem` values "are relative to the root html element";
    - its `rem` example sets `html { font-size: 100%; }`.
- Browser zoom (Ctrl and +) scales `px` too. What `rem` with a `100%` root adds is respect for the reader's default
  font-size setting. Tailwind's spacing is also `rem` (`--spacing: 0.25rem`), so buttons and fields grow with the text.
- [Radix Themes: Text](https://www.radix-ui.com/themes/docs/components/text) and
  [Heading](https://www.radix-ui.com/themes/docs/components/heading), read 2026-12-17, no date on the pages.
- Not verified: how each browser applies a changed default font size. Only the documents above were read, and nothing
  was tested in a browser.
- Related: ADR 00002 (folders), 00009 (Base UI, Figma first), 00010 (Figma names in code), 00011 (test-first).
