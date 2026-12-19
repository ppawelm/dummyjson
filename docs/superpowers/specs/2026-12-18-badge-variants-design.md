# Badge variants and ProductStatusBadge: design

Short design. The decision-maker approved it on 2026-12-18 ("yes, write the spec and the plan"), after answering the
questions about variant names, the variant set, tone style, status colours, status text and where the session-only
limitation is stated.

## Intent

`components/ui/badge` has two product variants, `category` and `status`, and its doc comment talks about products
created or edited in this session. `components/ui` must not know about the business domain. The badge gets colour
variants named the same way as `Button`'s, and the product rule (which colour and text a status gets) moves to a
component in `features/products`.

## Goals

1. **`Badge`** (`components/ui/badge/badge.tsx`) has no product words left, in code or comments.
    - Variants:

        | Variant       | Classes                                                     | Note                                 |
        | ------------- | ----------------------------------------------------------- | ------------------------------------ |
        | `outline`     | `text-foreground` (keeps the base `border`)                 | **Default.** Today's category look   |
        | `primary`     | `border-transparent bg-primary text-primary-foreground`     | Same colours as the primary button   |
        | `secondary`   | `border-transparent bg-secondary text-secondary-foreground` | Same colours as the secondary button |
        | `destructive` | `border-transparent bg-destructive-muted text-destructive`  | Soft tone                            |
        | `success`     | `border-transparent bg-success-muted text-success`          | Soft tone                            |
        | `info`        | `border-transparent bg-info-muted text-info`                | Soft tone                            |
        | `warning`     | `border-transparent bg-warning-muted text-warning`          | Soft tone                            |

    - The prop stays `variant`, as in `Button`. The base classes don't change.
    - One story per variant. The stories use neutral text, not product data.
2. **Two new colour tokens** in `src/index.css`: `--success-muted: var(--color-green-50)` and
   `--destructive-muted: var(--color-red-50)`, each mapped in `@theme inline` (`--color-success-muted`,
   `--color-destructive-muted`). The header comment that says `info` and `warning` aren't used yet is updated.
3. **`ProductStatusBadge`** (`features/products/components/product-status-badge/product-status-badge.tsx`):
    - takes `status: ProductStatus`;
    - `new` → `<Badge variant="success">New</Badge>`, `edited` → `<Badge variant="info">Edited</Badge>`;
    - has a story per status and a test that checks the text for each status.
4. **Call sites:** `ProductCard` and `ProductTableRow` render `<ProductStatusBadge status={status} />` instead of
   `<Badge variant="status">`. The category stays `<Badge>{product.category}</Badge>`, with the default `outline`.

## Non-goals

- **The session-only notice.** The decision is an info `Alert` on the products page, shown while the session has local
  changes: "Your changes are kept only until you refresh the page." The session overlay doesn't exist yet, so nothing
  can tell whether there are local changes. It is built with the overlay.
- No tooltip on the status badge. `Tooltip` doesn't open on touch screens, screen readers skip it, and it would make
  each badge an extra Tab stop.
- No ADR. Variant names of one component aren't an architecture decision.
- No change to `Button`, `Alert` or the `highlight` token (still used by `Button` and `EmptyState`).

## Constraints

- ADR 00002 / 00003: `components/` can't import from `features/`. `ProductStatusBadge` lives in the feature.
- Tailwind scans source as text, so each variant's classes are written out in full.
- Colour is never the only signal: the status badge always shows its word.

## Approaches

1. **Colour variants in `Badge`, plus `ProductStatusBadge` in the feature (chosen).** UI has one colour vocabulary;
   the product rule has one home.
2. **Colour variants, features pick the variant at each call site.** No new component, but the new → success,
   edited → info rule and the labels would be repeated in the card and the table row.
3. **One `ProductBadge` with a `kind` prop (category / status).** Moves the same mixed-up API one folder up; the
   category wrapper adds nothing over `<Badge>`.

The decision-maker first suggested `primary` / `secondary` names for today's two looks. They were rejected because
`primary` means a near-black fill in the tokens, and neither badge looks like that. The decision-maker then chose to
mirror `Button`'s names and add the status tones.

## Visible change

- Status badges become green ("New") or blue ("Edited") instead of grey, with capitalised text.
- The category badge looks the same.

## Calls made by Claude (check these)

- Soft tones have `border-transparent`, like today's `status` variant, so every badge is the same size.
- `--success-muted` is green-50 and `--destructive-muted` is red-50, matching `info-muted` (blue-50) and
  `warning-muted` (amber-50).
- The `ProductStatusBadge` test checks the text and one background class per status, because the status-to-tone
  mapping is the whole rule that component owns. Other colours are checked in Storybook, not by class names.

## Left to the builder

- Story names and the neutral sample text in the `Badge` stories.
- Whether the existing `New` / `Edited` stories of `ProductCard` need a change (they should keep working as they are).
- Updating the Badge component in Figma is a separate follow-up, if wanted.

> **Note (2026-12-18, after implementation):** Figma is updated. Foundations has `color/success-muted` and
> `color/destructive-muted`. Badge on "Components · Basics" has `Variant` = Outline, Primary, Secondary, Destructive,
> Success, Info, Warning. "Components · Product parts" has a new "Product status badge" (Status=New / Edited), used
> by the product card and the table row.
