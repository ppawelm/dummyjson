# Button, IconButton and Tooltip Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Install the test setup chosen in ADR 00011. Then, test-first, split `Button` into a text `Button` and an
`IconButton` that always has a Base UI tooltip, and move the existing icon-size uses over.

**Architecture:** One shared file in `components/ui/button/` holds the class variants and the click-blocking logic.
`Button` and `IconButton` are thin components on top of it. `Tooltip` wraps Base UI's Tooltip parts, so Base UI stays
inside `components/ui`. `IconButton` renders its `<button>` as the tooltip's trigger.

**Tech Stack:** React 19.3.1, TypeScript 6.0.3, Tailwind 4.3.5, Base UI 1.9.0, class-variance-authority 0.7.1,
Vitest 5.1.2, jsdom 31.3.0, Testing Library (react 16.3.3, dom 10.4.2, user-event 14.6.15, jest-dom 8.0.0), MSW
3.0.11.

**Spec:** `docs/superpowers/specs/2026-12-17-button-icon-button-tooltip-design.md`

**Commits:** none. The decision-maker reviews everything before anything is committed, and commits only on request.
Where the template says "Commit", this plan says "Check".

## Global Constraints

- Each component has its own folder with no `index.ts` (ADR 00002): `components/ui/icon-button/icon-button.tsx`,
  `components/ui/tooltip/tooltip.tsx`.
- Icons come only from `@/components/ui/icons/icons` (ADR 00010). Lint fails on any other `lucide-react` import.
- `@base-ui/react` is imported only inside `src/components/ui` (ADR 00009).
- New dev dependencies are exact versions: `vitest@5.1.2 jsdom@31.3.0 @testing-library/react@16.3.3
@testing-library/dom@10.4.2 @testing-library/user-event@14.6.15 @testing-library/jest-dom@8.0.0 msw@3.0.11`.
- `engines.node` becomes `^22.22.2 || ^24.15.0 || >=26`.
- Tests sit next to the code as `*.test.tsx`, and only test files import `src/testing/` (ADR 00002, 00003).
- `IconButton` sizes are 44 × 44 px on phones and 40 × 40 px from `md:` (`size-11 md:size-10`). The icon is 16 px.
- Tooltip look: `bg-foreground`, `text-background`, `text-xs` (12/16 px, regular), `px-2 py-1`, `rounded-md`,
  `max-w-xs`. The arrow is a 10 × 5 px triangle in `fill-foreground`. Side `top`. The arrow's tip sits 8 px from the
  button.
- `npm run lint`, `npx tsc -b`, `npx prettier --check .` and `npm test` pass at the end of every task.

## Review Focus

Things the spec implies that jsdom tests can't exercise or that are easy to miss. Each one has a check in the owning
task:

1. **A pending or `aria-disabled` icon button still shows its tooltip on mouse hover.** jsdom loads no CSS, so
   `pointer-events: none` can't be caught there. Checked in a real browser in Task 6.
2. **On a touch screen, tapping an icon button runs its action, and no tooltip appears or sticks.** Checked in Task 6
   with touch emulation.
3. **Near the top of the window, the tooltip flips below the button, and the arrow still points at it.** Checked in
   Task 6 with a story placed at the top edge.
4. **Escape closes the tooltip and leaves focus on the button.** Tested in Task 3.
5. **Moving from one icon button to the next shows only the new tooltip.** Tested in Task 3.

---

### Task 1: Test setup (ADR 00011)

**Files:**

- Modify: `package.json` (dev dependencies, `"test": "vitest"`, `engines.node`)
- Modify: `vite.config.ts` (add `/// <reference types="vitest/config" />` and a `test` block)
- Create: `src/testing/setup.ts`, `src/testing/server.ts`, `src/testing/render.tsx`
- Create: `src/testing/setup.test.tsx`
- Modify: `README.md` (a "Tests" section with `npm test`)

**Interfaces:**

- Produces: `server` from `@/testing/server`, an MSW `setupServer()` with no handlers yet. Feature tests add handlers
  with `server.use(...)`.
- Produces: `render(ui: ReactElement): RenderResult` from `@/testing/render`. For now it's Testing Library's `render`.
  Task 3 adds the tooltip provider as its wrapper.

- [ ] **Step 1: Write the failing test** `src/testing/setup.test.tsx`

```tsx
test('jest-dom matchers are available', () => {
    render(<button type="button">Save</button>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeVisible();
});

test('a request with no fake response fails instead of reaching the real API', async () => {
    await expect(fetch('https://dummyjson.com/products')).rejects.toThrow();
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run src/testing/setup.test.tsx`. Expected: fails, because `vitest` isn't installed.

- [ ] **Step 3: Install and configure**

- Install the exact dev dependencies from Global Constraints. Add `"test": "vitest"` and the new `engines.node`.
- `vite.config.ts`: `test: { environment: 'jsdom', setupFiles: ['./src/testing/setup.ts'] }`.
- `src/testing/server.ts`: `export const server = setupServer();` from `msw/node`.
- `src/testing/setup.ts`:
    - `import '@testing-library/jest-dom/vitest'`;
    - `beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))`;
    - `afterEach(() => { cleanup(); server.resetHandlers(); })`;
    - `afterAll(() => server.close())`.
- `src/testing/render.tsx`: export `render`, as described in Interfaces.
- `README.md`: add a "Tests" section with a table row: `npm test` runs the component and integration tests in Vitest,
  with jsdom and a fake API (MSW).

- [ ] **Step 4: Run it and see it pass**

Run: `npx vitest run src/testing/setup.test.tsx`. Expected: 2 passed, and no warnings.

- [ ] **Step 5: Check**

Run: `npm run lint && npx tsc -b && npx prettier --check .`. Expected: all pass. The boundaries rules already allow
`src/testing/`.

---

### Task 2: Shared button parts, and `Button` for text only

**Files:**

- Create: `src/components/ui/button/button-base.ts`
- Modify: `src/components/ui/button/button.tsx`
- Modify: `src/components/ui/link-button/link-button.tsx` (imports from `button-base`)
- Create: `src/components/ui/button/button.test.tsx`
- Modify: `src/components/ui/button/button.stories.tsx` (remove the `Icon*` stories; add `Square`)

**Interfaces:**

- Produces, in `button-base.ts`:
    - `buttonVariants`, the cva from today's `button.tsx`, without the two `pointer-events-none` classes in its base.
      Variants: `primary | secondary | outline | destructive | ghost | link`. Sizes: `default`, `compact`, `square`
      (`size-11 md:size-10`) and `icon` (`size-11 md:size-10`).
    - `type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'destructive' | 'link'`.
    - `type IconButtonVariant = 'primary' | 'secondary' | 'outline' | 'destructive' | 'ghost'`.
    - `blockClicks({ pending, ariaDisabled, onClick }): { blocked: boolean; 'aria-disabled': true | undefined; onClick }`.
      When `blocked`, `onClick` is `(event) => event.preventDefault()`, which today's code does inline.
- Produces, in `button.tsx`: `Button`, with `ButtonProps = ComponentProps<'button'> & { variant?: ButtonVariant; size?:
'default' | 'compact' | 'square'; pending?: boolean }`. `Button` adds `disabled:pointer-events-none
aria-disabled:pointer-events-none` itself. It defaults to `type="button"`. Pending shows the spinner before the
  children.
- `link-button.tsx` uses `ButtonVariant` from `button-base`. It's the same set as today's `TextButtonVariant`.

- [ ] **Step 1: Write the tests** `button.test.tsx`

They describe today's behavior, so they pass before the refactor (characterization tests). The `@ts-expect-error`
lines go inside `void (() => { ... })`, so `tsc -b` checks them without running them.

```tsx
test('runs onClick', ...)  // click "Save" → onClick called once
test('does not submit its form unless type="submit"', ...)  // <form onSubmit={submit}><Button>Save</Button></form>, click → submit not called
test('while pending, ignores click, Enter and Space, and keeps focus', ...)
// render pending, tab to it → toHaveFocus(); click, {Enter}, ' ' → onClick not called; toHaveAttribute('aria-disabled', 'true')
test('while pending, shows a spinner hidden from screen readers, and keeps its name', ...)
// getByRole('button', { name: 'Saving…' }).querySelector('svg') → toHaveAttribute('aria-hidden', 'true')
test('a pending submit button does not submit its form', ...)
test('aria-disabled blocks clicks but keeps focus', ...)
test('square size takes one character', ...)  // <Button size="square" aria-label="Page 3">3</Button> → getByRole('button', { name: 'Page 3' })

void (() => {
    // @ts-expect-error ghost is only for icon buttons
    <Button variant="ghost">Close</Button>;
    // @ts-expect-error the icon size belongs to IconButton
    <Button size="icon" aria-label="Close" />;
});
```

- [ ] **Step 2: Run them**

Run: `npx vitest run src/components/ui/button` and `npx tsc -b`. Expected: the runtime tests pass. `tsc` fails,
because both `@ts-expect-error` lines are still valid code (unused directive), and `size="square"` doesn't exist yet.

- [ ] **Step 3: Implement** `button-base.ts`, then the new `button.tsx`, as in Interfaces. Update `link-button.tsx`.
      Remove `ghost` and `size="icon"` from `Button`'s stories, and add a `Square` story ("3", named "Page 3").

- [ ] **Step 4: Run and see it pass**

Run: `npx vitest run src/components/ui/button && npx tsc -b`. Expected: tests pass. `tsc` fails only in
`image-url-row.tsx` and `pagination.tsx`, which still use `size="icon"`. Task 4 and Task 5 fix those. If anything
else fails, fix it here.

- [ ] **Step 5: Check**

Run: `npm run lint`. Expected: passes.

---

### Task 3: `Tooltip`

**Files:**

- Create: `src/components/ui/tooltip/tooltip.tsx`, `tooltip.test.tsx`, `tooltip.stories.tsx`
- Modify: `src/testing/render.tsx` (wrap in `TooltipProvider delay={0}`)
- Modify: `src/app/app-layout.tsx` (wrap `AppShell` in `TooltipProvider`)

**Interfaces:**

- Produces: `Tooltip({ label, children, defaultOpen }: { label: string; children: ReactElement; defaultOpen?: boolean
})`. `children` is the trigger element. It's passed to Base UI's `Tooltip.Trigger` as `render`, so it must be an
  element that takes a ref and spreads props, such as a `<button>`. The popup text is `label`. `defaultOpen` is for
  stories.
- Produces: `TooltipProvider({ delay, children }: { delay?: number; children: ReactNode })`, which wraps Base UI's
  `Tooltip.Provider`. The app uses Base UI's default delay. Tests use `delay={0}`.
- Parts: `Tooltip.Root` → `Trigger render={children}` → `Portal` → `Positioner side="top" sideOffset={13}`. That's 8 px
  to the arrow's tip, plus the 5 px arrow. Then `Popup` (classes from Global Constraints) holds `label` and `Arrow`.
  `Arrow` holds a `<svg width="10" height="5" viewBox="0 0 10 5" aria-hidden><path d="M0 0h10L5 5z"/></svg>`, and is
  placed at the popup's edge facing the button. It turns 180° when Base UI puts the popup below
  (`data-side="bottom"`).

- [ ] **Step 1: Write the failing tests** `tooltip.test.tsx` (with `render` from `@/testing/render`)

```tsx
test('shows its label when the trigger is hovered', ...)
// <Tooltip label="Remove image 1"><button type="button" aria-label="Remove image 1">x</button></Tooltip>
// user.hover(button) → expect(await screen.findByText('Remove image 1')).toBeVisible()
test('shows its label on keyboard focus', ...)  // user.tab() → findByText visible
test('Escape hides it and focus stays on the trigger', ...)  // tab, {Escape} → waitFor text gone; button toHaveFocus()
test('moving to the next trigger shows only the new tooltip', ...)
// two Tooltips "Edit" and "Delete"; hover Edit, then hover Delete → findByText('Delete') visible, queryByText('Edit') null
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/components/ui/tooltip`. Expected: fails, because `tooltip.tsx` doesn't exist.

- [ ] **Step 3: Implement** `tooltip.tsx` as in Interfaces. Wrap `render` and `AppLayout` in the provider. Add stories:
      `Open` (`defaultOpen`, over an outline 40 px button) and `NearTopEdge` (`defaultOpen`, trigger at the top of the
      canvas, so the popup flips below).

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/components/ui/tooltip`. Expected: 4 passed, no warnings.

- [ ] **Step 5: Check**

Run: `npm run lint && npx prettier --check .`. Expected: passes. The boundaries rules allow `app/` to import
`components/`.

---

### Task 4: `IconButton`, and the image row moves to it

**Files:**

- Create: `src/components/ui/icon-button/icon-button.tsx`, `icon-button.test.tsx`, `icon-button.stories.tsx`
- Modify: `src/components/ui/image-url-row/image-url-row.tsx`
- Create: `src/components/ui/image-url-row/image-url-row.test.tsx`

**Interfaces:**

- Consumes: `buttonVariants`, `IconButtonVariant` and `blockClicks` from `button-base`; `Tooltip` from Task 3;
  `IconComponent` and `SpinnerIcon` from `icons`.
- Produces: `IconButton`, with `IconButtonProps = Omit<ComponentProps<'button'>, 'children' | 'aria-label' |
'disabled'> & { icon: IconComponent; label: string; variant?: IconButtonVariant; pending?: boolean }`. The default
  variant is `outline`. It renders `<Tooltip label={label}><button aria-label={label} …>`, with the icon (or, while
  pending, the spinner) `aria-hidden`. It keeps pointer events when blocked, so hover still opens the tooltip. It shows
  no hover color while blocked (for example `not-aria-disabled:hover:…` on the variant's hover class). It defaults to
  `type="button"`.

- [ ] **Step 1: Write the failing tests**

`icon-button.test.tsx`:

```tsx
test('is named by its label, and its icon is hidden from screen readers', ...)
// <IconButton icon={CloseIcon} label="Remove image 1" /> → getByRole('button', { name: 'Remove image 1' }); its svg aria-hidden="true"
test('shows its label in a tooltip on hover and on focus', ...)
test('runs onClick, and does not submit its form', ...)
test('while pending, shows the spinner instead of the icon, keeps its name and tooltip, and ignores clicks', ...)
// pending → exactly one svg, with the animate-spin class; hover → findByText label; click → onClick not called
test('aria-disabled keeps focus and the tooltip, and ignores clicks', ...)

void (() => {
    // @ts-expect-error link is only for text buttons
    <IconButton icon={CloseIcon} label="Close" variant="link" />;
    // @ts-expect-error label is required
    <IconButton icon={CloseIcon} />;
    // @ts-expect-error no children; the icon prop draws the icon
    <IconButton icon={CloseIcon} label="Close">x</IconButton>;
    // @ts-expect-error use aria-disabled, which keeps focus and the tooltip
    <IconButton icon={CloseIcon} label="Close" disabled />;
});
```

`image-url-row.test.tsx`:

```tsx
test('the remove button is named "Remove image N", shows that name on hover, and calls onRemove', ...)
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/components/ui/icon-button src/components/ui/image-url-row`. Expected: `icon-button` fails
because the file doesn't exist. The image row's hover check fails because the row has no tooltip yet.

- [ ] **Step 3: Implement** `icon-button.tsx` as in Interfaces. Switch the image row to `<IconButton icon={CloseIcon}
label={`Remove image ${position}`} onClick={onRemove} />`. Add stories: `Primary`, `Secondary`, `Outline`,
      `Destructive`, `Ghost`, `Pending` and `Unavailable` (`aria-disabled`). Each uses `CloseIcon` and the label "Close",
      as in Figma.

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/components/ui/icon-button src/components/ui/image-url-row && npx tsc -b`. Expected: tests
pass. `tsc` fails only in `pagination.tsx`.

- [ ] **Step 5: Check**

Run: `npm run lint`. Expected: passes.

---

### Task 5: Pagination uses the square `Button`

**Files:**

- Modify: `src/components/ui/pagination/pagination.tsx`
- Create: `src/components/ui/pagination/pagination.test.tsx`

**Interfaces:**

- Consumes: `Button` with `size="square"` (Task 2).

- [ ] **Step 1: Write the test**

```tsx
test('page buttons are named "Page N", mark the current page, and change the page', ...)
// page 2 of 3 → getByRole('button', { name: 'Page 2' }) toHaveAttribute('aria-current', 'page');
// 'Page 1' has no aria-current; click 'Page 3' → onPageChange(3)
```

- [ ] **Step 2: Run it**

Run: `npx vitest run src/components/ui/pagination && npx tsc -b`. Expected: the test passes (it describes today's
behavior), and `tsc` fails on `size="icon"` in `pagination.tsx`.

- [ ] **Step 3: Change** `size="icon"` to `size="square"` in `pagination.tsx`.

- [ ] **Step 4: Run and see it pass**

Run: `npm test -- --run && npx tsc -b`. Expected: all tests pass and `tsc` passes.

- [ ] **Step 5: Check**

Run: `npm run lint && npx prettier --check .`. Expected: passes.

---

### Task 6: Verify in a real browser, and update the records

**Files:**

- Modify: `.ADL/00009-ui-component-library.md` (the two "Planned" bullets become done, with the date)
- Scratch only: a Playwright script in the scratchpad that drives Storybook in Edge. It isn't added to the repo.

- [ ] **Step 1: Automated accessibility check** of every story at 320 and 1280 px in Edge, with axe-core. Expected:
      0 violations.
- [ ] **Step 2: Tooltip in a real browser** (Review Focus 1–3), on the IconButton and Tooltip stories at 1280 px:
    - hover `Outline`: the tooltip appears above, and the arrow's tip is 8 ± 1 px from the button's top edge;
    - Tab to it: the tooltip appears, and Escape closes it while focus stays;
    - hover `Pending` and `Unavailable`: the tooltip appears;
    - `NearTopEdge`: the popup is below the trigger, and the arrow points up;
    - with touch emulation (`hasTouch`), tap `Outline`: `onClick` runs (the Actions panel or a counter), and no tooltip
      is visible 1 s later.
- [ ] **Step 3: Compare with Figma.** Screenshot the IconButton and Tooltip stories, and compare them with Figma nodes
      `70:287` (Icon button) and `97:28` (Tooltip).
- [ ] **Step 4: Update ADR 00009's** "Planned" bullets to say what shipped. Leave every record's status unchanged.
- [ ] **Step 5: Final check**

Run: `npm test -- --run && npm run lint && npx tsc -b && npx prettier --check . && npm run build`. Expected: all pass.
