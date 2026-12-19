# Button, IconButton and Tooltip

Date: 2026-12-17. Decision-maker: pawel. Status: draft, for approval.

## Why

Figma already has two separate components, "Button" and "Icon button", plus a new "Tooltip" (file
`RzpYL4s3ZIFirMr1mCqTjc`: Button and Icon button on "Components · Basics (draft)", Tooltip on "Components · Feedback
(draft)", node `97:28`). In code, one `Button` does both jobs, with a union type to enforce three rules: an icon button
needs an `aria-label`, `ghost` is only for icons, and `link` is only for text. Splitting it:

- makes the code match Figma, component for component;
- makes each component's props simple, so misuse is a type error without a union;
- gives every icon button a visible name on desktop, through the tooltip, because an icon alone (a pencil, a bin) can be
  unclear.

## Goals

1. **`Button` is for text.** Variants `primary`, `secondary`, `outline`, `destructive` and `link`. Sizes `default`
   (44 px on phones, 40 px from `md:`), `compact` (32 px, table rows) and a new **`square`**, the same height and width
   as `default`, for a single character. Pending and `aria-disabled` behave exactly as today. Text and an icon together
   stay allowed, as in the "Add image" story.
2. **`IconButton` is for one icon.** Props:
    - `icon: IconComponent`, from `@/components/ui/icons/icons` (ADR 00010). `IconButton` draws it, hidden from screen
      readers.
    - `label: string`, required. It's both the button's accessible name (`aria-label`) and the tooltip's text, so the
      two can't differ.
    - `variant`: `primary`, `secondary`, `outline`, `destructive` or `ghost`. Default `outline`, as in Figma.
    - `pending`, `aria-disabled`, `onClick`, `type` and the other `<button>` props, which block clicks as in `Button`.
      There's no `disabled`, `aria-labelledby` or `title` (see "Claude's calls").
      While pending, the spinner replaces the icon, and the name and tooltip stay.
    - No `children` and no `size`. It's 44 × 44 px on phones and 40 × 40 px from `md:`, as in Figma.
3. **`Tooltip` names an `IconButton`**, built on Base UI's Tooltip with its Arrow part, as designed in Figma:
    - a dark bubble (`bg-foreground`, `text-background`), 12 px text (`text-xs`), 8 px side and 4 px top and bottom
      padding, `rounded-md`;
    - a 10 × 5 px arrow in the bubble's color, pointing at the button;
    - above the button by default, with the arrow's tip 8 px from the button, so it clears the focus ring. Base UI flips
      it when there's no room;
    - it opens on hover and on keyboard focus, and Escape closes it. Base UI turns it off on touch screens.
4. **Existing uses move over:**
    - the image row's remove button becomes `IconButton` (`outline`, `CloseIcon`, label "Remove image N");
    - pagination's page numbers become `Button` with `size="square"`. They keep `aria-label="Page N"` and
      `aria-current`.
5. **Tests come first** (superpowers' test-driven workflow), on the setup from ADR 00011, which this work also installs.
6. **Stories** for `Button`, `IconButton` (one per variant, pending, disabled) and `Tooltip`, matching the Figma
   blocks.

## Non-goals

- **The toast's close button stays as it is.** It's Base UI's own Toast Close part, smaller than an `IconButton`, and
  Base UI hides it from screen readers until the toasts are hovered or focused (ADR 00011). Moving it to `IconButton`
  is a follow-up.
- **No tooltips on text buttons.** Their text already names them.
- **No edit or delete icon buttons in product rows.** They stay text buttons for now.
- **`LinkButton` doesn't change,** apart from using the renamed variant type. There's no icon link button.
- **Stories don't run as tests.** ADR 00011 leaves that to the end-to-end record.

## Anti-goals

These would make the change a failure even if it works:

- An icon button whose name exists only in the tooltip. Touch screens and screen readers never see the tooltip.
- A tooltip that takes focus, traps it, or stays open after Escape.
- A tooltip that covers the focus ring of the button it names.
- Any feature or route importing `@base-ui/react` directly. Base UI stays inside `components/ui` (ADR 00009).

## Constraints

- Each component has its own folder with no `index.ts` (ADR 00002): `components/ui/icon-button/icon-button.tsx`,
  `components/ui/tooltip/tooltip.tsx`.
- Icons come only from `@/components/ui/icons/icons` (ADR 00010, enforced by lint).
- The import rules in `eslint.boundaries.js` must keep passing (ADR 00003).
- The test setup is the one ADR 00011 chose: Vitest with jsdom, Testing Library, user-event, jest-dom and MSW, as
  exact dev dependencies, with `npm test` running `vitest`, a `test` block in `vite.config.ts`, a setup file in
  `src/testing/`, and `engines.node` set to `^22.22.2 || ^24.15.0 || >=26`.
- Base UI 1.9.0 is already installed. Nothing else new is installed for the components.

## Approaches

1. **Two components sharing one style definition and one pending/disabled implementation** (chosen). `Button` and
   `IconButton` are separate exports with their own simple props. The class variants and the click-blocking logic are
   written once and used by both, so a style or behavior fix lands in both.
2. **Keep one `Button` with a union type** (today's code). It works, but the type is hard to read, it doesn't match
   Figma, and it has no place for the tooltip.
3. **`IconButton` as a thin wrapper that renders `Button size="icon"`.** It's the smallest change, but `size="icon"`
   stays in `Button`'s public props, so the misuse the split is meant to prevent is still possible.

The decision-maker chose to split the component on 2026-12-17. Choosing approach 1 over approach 3 is Claude's call,
because approach 3 keeps the problem the split is meant to fix.

## Decided

- `label` is required, and is both the accessible name and the tooltip text (decision-maker, 2026-12-17).
- The tooltip has an arrow (decision-maker, 2026-12-17).
- `ghost` exists only on `IconButton`, and `link` only on `Button` (decision-maker, earlier on 2026-12-17).
- Pagination's page numbers use a `square` size of `Button`, not `IconButton` (proposed on 2026-12-17, not objected
  to).
- Tests use ADR 00011's option A (decision-maker, 2026-12-17).

## Claude's calls (for the decision-maker to check)

- **The tooltip keeps working while an icon button is pending or unavailable.** `Button` ignores the mouse in those
  states (`pointer-events: none`), which is fine for text, but it would leave a pending icon button unnamed on hover and
  a disabled one impossible to identify with a mouse. So `IconButton` keeps pointer events when pending or
  `aria-disabled` (clicks are still blocked in code), and it doesn't accept `disabled`, which would also take it out of
  the keyboard order. "Unavailable" is `aria-disabled`, which keeps focus and the tooltip. (The decision-maker asked to
  have this decided during implementation and reviewed afterwards, 2026-12-17.)

- **`IconButton` takes no `aria-labelledby` or `title`** (after the final review). `aria-labelledby` would override `label`
  as the name, so the name and the tooltip could differ. `title` would add a second, native tooltip.
- **Values Figma doesn't pin down.** The icon inside `IconButton` is 16 px, as in Figma's Icon button. `ghost` hovers to
  `bg-muted`, as `Button` does today. The tooltip text is regular weight (Figma's "Draft/Small", 12/16 px). It wraps at
  `max-w-xs` (320 px), which Figma doesn't show because its labels are short. The hover delay is Base UI's default
  (600 ms).
- **Documentation is part of the work.** The README gets the `npm test` command (CLAUDE.md, ADR 00011). ADR 00009's
  "Planned" notes become "Done" once the split ships. Whether ADR 00011 is `accepted` is the decision-maker's call, and
  this work doesn't change any record's status.

## Left to the builder

- Where the shared style and pending logic live, as long as there's one copy and only `components/ui` uses it.
- Whether a Base UI Tooltip Provider is mounted, and where. It's optional: it only makes neighboring tooltips open
  without a second delay. If it is mounted, it goes in `src/app/` through a wrapper exported from
  `components/ui/tooltip`, and in Storybook's preview.
- Story names and exact Tailwind classes, as long as they match Figma.
- How tests check the type rules, for example `@ts-expect-error` lines that `tsc` checks.

## How we'll know it's done

- `npm test` passes, and each behavior below has a test written before its code:
    - `Button` runs `onClick`, and while pending or `aria-disabled` it ignores clicks, Enter and Space, keeps focus, and
      doesn't submit its form;
    - `IconButton` is found by role and its `label`, its icon is hidden from screen readers, and pending keeps the
      name;
    - hovering an `IconButton` shows its label in a tooltip, keyboard focus does too, and Escape hides it;
    - the image row's remove button is still named "Remove image N", and pagination's buttons are still "Page N" with
      `aria-current` on the current page.
- `tsc` rejects `ghost` on `Button`, `link` on `IconButton`, an `IconButton` without `label`, and `children` on
  `IconButton`.
- `npm run lint`, `tsc -b` and Prettier pass.
- In Storybook, the automated accessibility check finds no violations at 320 and 1280 px, and the stories match the
  Figma blocks.
- In a real browser (Edge), hovering and tabbing to an icon button show the tooltip above it with its arrow, clear of
  the focus ring, and Escape closes it.
