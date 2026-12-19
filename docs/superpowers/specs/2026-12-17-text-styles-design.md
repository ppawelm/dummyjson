# Text styles and the `Text` component

Date: 2026-12-17. Decision-maker: pawel. Status: approved 2026-12-17.

## Why

ADR 00012 (accepted) decides how text styles are applied: named Tailwind theme tokens under the Figma names, and a
`Text` component on top of them. Today each component writes its own sizes, and they have drifted. This work puts the
decision into the code.

## Goals

1. **Tokens in `src/index.css`**, in `rem`, from Figma's Foundations → Typography table:
    - `--text-page-title` (1.5rem / 2rem, 600);
    - `--text-page-title-desktop` (1.875rem / 2.25rem, 600), for 768 px and up;
    - `--text-section-title` (1.125rem / 1.75rem, 600);
    - `--text-body` (0.875rem / 1.25rem, 400);
    - `--text-label` (0.875rem / 1.25rem, 500);
    - `--text-small` (0.75rem / 1rem, 400).

    Each token sets its line height and weight through Tailwind's `--line-height` and `--font-weight` sub-keys.

2. **Root rules:** `html { font-size: 100% }`, and `body` uses `text-body`. Text with no size class is body text.
3. **`Text`** (`components/ui/text/text.tsx`):
    - `variant` is `page-title`, `section-title`, `body`, `label` or `small`, and defaults to `body`. `page-title` is
      `text-page-title md:text-page-title-desktop`.
    - `tag` is one of `h1`–`h6`, `p`, `span`, `div`, `dt`, `dd` and `label`, and defaults to `p`.
    - It takes `htmlFor` only when `tag` is `label`. It passes `className`, `id`, `aria-*`, other HTML attributes and
      `ref` on.
4. **Existing code moves over:**
    - plain text elements become `Text`;
    - elements that aren't plain tags (router links, table headers, Base UI parts, buttons, the badge, the tooltip) use
      the token classes;
    - `text-sm` that only repeats body goes;
    - the empty state's code becomes `page-title`, so it's 24 px on phones.
5. **Stories** for `Text` that match the Figma table.

## Non-goals

- **Field text stays as it is** (`text-base md:text-sm` in the inputs, selects and textareas). ADR 00012 leaves it to
  the fields.
- **No lint rule for raw sizes** (ADR 00012, question 4).
- No change to colors, spacing or anything else in the Figma foundations.

## Anti-goals

- A heading that changes level or stops being a heading because of the move.
- Text sized in `px`, or a root font size other than `100%`.
- A visible change other than the deliberate ones:
    - the empty state's code on phones;
    - the confirm dialog's description, which becomes 14 px on phones;
    - pagination's "Page 1 of 2", which becomes 14 px.

## Constraints

- ADR 00002: own folder, no `index.ts`.
- ADR 00003: boundaries lint.
- ADR 00009: Base UI only in `components/ui`.
- ADR 00011: test-first, with `npm test`.
- Tailwind 4.3.5: `text-{name}` reads `--text-{name}` with its `--line-height` and `--font-weight` sub-keys.

## Approaches

ADR 00012 compared the `Text` component alone, the tokens alone, both together, a `Text` and `Heading` pair, and plain
classes. The decision-maker chose both together. There's one sensible way to build that decision.

## Left to the builder

- Whether Base UI parts get the token class or `render={<Text …/>}`. The default is the class.
- Story layout.

## How we'll know it's done

- `npm test`, `npm run lint`, `npx tsc -b`, Prettier and `npm run build` pass.
- `Text` tests cover the default `p` and body look, a chosen tag, a `label` linked by `htmlFor`, and props passed on.
  Type tests reject `htmlFor` on non-label tags and tags outside the list.
- A search of `src/` finds no `text-xs`, `text-sm`, `text-lg`, `text-2xl`, `text-3xl`, `font-medium` or
  `font-semibold`, outside field text.
- In Edge, with the browser's default font size at 20 px, body text measures 17.5 px and the page title 30 px on a
  phone. Nothing is cut off. The accessibility scan finds no violations.
