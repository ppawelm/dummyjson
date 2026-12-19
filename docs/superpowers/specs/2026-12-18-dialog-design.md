# Dialog, and ConfirmDialog built on it: design

Short design. The decision-maker (pawel) approved it on 2026-12-18 ("I approve"), after answering the questions about
its purpose, the slot API, ConfirmDialog's props and name, the close button, scrolling, width, the Figma structure and
the alert mode.

## Intent

`ConfirmDialog` is today the only dialog, and its shell (portal, backdrop, popup, title, buttons) is written inside it.
A generic `Dialog` with three slots, header, body and footer, becomes the one dialog shell, so the next dialog,
whatever it is, reuses its look and behavior. No second dialog is planned yet. `ConfirmDialog` is rebuilt on it and
keeps working exactly as it does now.

Following the rule in `CLAUDE.md`, Figma is updated first and the code is built to match it one to one.

## Goals

1. **Figma first** (file `RzpYL4s3ZIFirMr1mCqTjc`, page "Components · Feedback (draft)"), in a new "Block / Dialog" above
   "Block / Confirm dialog":
    - **`Dialog`**: `Size` = Desktop / Phone, with native slots `Header`, `Body` and `Footer`. 420 px wide on desktop.
      The phone width is the same as today's Confirm dialog phone variant.
    - **`Dialog header`**: `Close` = No / Yes. The title uses the Section title text style, the description uses Body in
      the muted color, and the optional ✕ is an `Icon button` instance (Ghost, `Icon / close`).
    - **`Dialog footer`**: `Size` = Desktop / Phone, with a slot for the buttons. Desktop puts them in a row, aligned
      right. Phone stacks them full width with the main action on top.
    - **`Confirm dialog`** keeps its name and its `Size` variants, but is rebuilt as a `Dialog` instance with a
      `Dialog header` (Close=No) and a `Dialog footer` holding Cancel (Outline) and Delete (Destructive). There's no
      body. It must look the same as now.
    - The block's description says what each slot is for, and that the ✕ is never used in alert dialogs.
2. **`components/ui/dialog/dialog.tsx`**, built from compound parts:
    - **`Dialog`**: `open`, `onOpenChange`, `alert?: boolean`, `children`. With `alert` it uses Base UI's
      `AlertDialog.Root`, so the popup has `role="alertdialog"` and clicking outside doesn't close it. Without it, it
      uses `Dialog.Root`. Base UI's Portal, Backdrop, Popup, Title, Description and Close are the same components under
      both roots, so only the root changes. `Dialog` renders the portal, the backdrop and the popup, with today's
      classes from `ConfirmDialog`.
    - **`DialogHeader`**: `closable?: boolean` (default `false`). When it's on, it shows an `IconButton` (ghost,
      `CloseIcon`, label "Close") at the top right, rendered through Base UI's `Close`.
    - **`DialogTitle`** and **`DialogDescription`**: Base UI's Title and Description, styled as the Section title and
      Body (muted) text styles. The title is what screen readers announce as the dialog's name.
    - **`DialogBody`**: the only part that scrolls. The popup is capped at the screen height, and the header and footer
      stay in place.
    - **`DialogFooter`**: a row aligned right from `md:` up; below that, a full-width stack with the last child on
      top. Callers put the main action last.
    - **`DialogClose`**: Base UI's `Close`, for footer buttons such as Cancel.
    - One width (420 px), and no `size` prop.
3. **`ConfirmDialog`** keeps its name, its folder and its props (`open`, `onOpenChange`, `title`, `description`,
   `confirmLabel`, `onConfirm`, `pending`). Inside it's `<Dialog alert>` with a header and a footer. While `pending`, it
   still ignores Escape and Cancel, and the confirm button is still `destructive`. Its doc comment still says it's for
   deletes.
4. **Stories** for `Dialog`: Default (header, body and footer), Closable (✕ on), Long body (shows the body scrolling),
   and Alert. The `ConfirmDialog` stories stay as they are.
5. **Tests** (Vitest + Testing Library, ADR 00011):
    - `Dialog`: the dialog is named by its title; `alert` gives `role="alertdialog"` and plain gives `role="dialog"`;
      the ✕ appears only with `closable` and closes the dialog; Escape closes it.
    - `ConfirmDialog`, which has no tests today: focus starts on Cancel; Confirm calls `onConfirm`; while `pending`,
      Escape and Cancel don't close it.
6. **Check against Figma:** screenshot the `Dialog` and `ConfirmDialog` stories at 320 and 1280 px, and compare them with
   the new Figma nodes. Run axe on the stories.

## Non-goals

- No second dialog: no filter panel, no form dialog, no unsaved-changes prompt.
- No `size` prop and no second width.
- No confirm variant other than `destructive`. If a confirmation other than a delete is ever needed, it's built on
  `Dialog` then.
- No rename of `ConfirmDialog` (decision-maker's choice).
- No ADR: it adds a component on top of a library ADR 00009 already uses.

## Constraints

- `components/ui` knows nothing about products. The Delete text arrives through props, as it does today.
- Base UI tooltips don't show on touch screens, so the ✕'s icon has to be clear on its own (it is: `Icon / close`).
- Focus stays inside the dialog, and returns to the button that opened it when the dialog closes (Base UI does this).

## Approaches

1. **An `alert` prop on one `Dialog` (chosen).** It switches only the Base UI root. There's one Dialog in code and one
   in Figma.
2. **Two roots, `Dialog` and `AlertDialog`, sharing the parts.** This mirrors Base UI, but it gives one Figma component
   two code entry points, and repeats or splits out the shell styling.
3. **shadcn's `dialog`.** Dropped: ADR 00009 found little shadcn code survives the Figma match, and its CLI doesn't find
   files in our one-folder-per-component layout.

For the slots, compound parts were chosen over slot props (`header={…}`) and over a required `title` prop. Each part
matches a Figma slot or component, and any part can be left out.

## Visible change

None in the app. `ConfirmDialog` looks and behaves the same. Storybook gains the `Dialog` stories.

## Calls made by Claude (check these)

- In alert mode, `DialogHeader` ignores `closable`, both in code and in Figma (the variant isn't used there). An
  alertdialog is closed through its buttons.
- With `closable` on, focus starts on the ✕, the first focusable element. This is Base UI's default. In `ConfirmDialog`
  it's Cancel, as today.
- Today's popup padding (24 px) and gaps (24 px between sections, 8 px between title and description) carry over
  unchanged into the parts, so `ConfirmDialog` stays pixel for pixel the same.
- `ConfirmDialog`'s new test file comes with this change, because the rebuild is what puts its behavior at risk.

## Left to the builder

- Exact Tailwind classes and story names, as long as they match Figma.
- The sample text in the `Dialog` stories (neutral, not about products).
- How the long-body story makes its body tall enough to scroll.
