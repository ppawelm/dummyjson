# Text Styles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put ADR 00012 into the code: text tokens in `rem`, a `100%` root with body as the default, a `Text`
component, and every hand-written text size moved onto them.

**Architecture:** The tokens live in `src/index.css` as Tailwind theme variables, so `text-body` and the others each set
size, line height and weight. `Text` maps a `variant` to those classes and renders the chosen `tag`. Code that isn't a
plain tag uses the classes directly.

**Tech Stack:** Tailwind 4.3.5, React 19.3.1, TypeScript 6.0.3, class-variance-authority 0.7.1, Vitest 5.1.2 with
Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-17-text-styles-design.md` (and `.ADL/00012-text-styles.md`)

**Commits:** none. The decision-maker reviews and commits. "Check" replaces "Commit".

## Global Constraints

- Token values, exactly (size / line height, weight):
    - `page-title` 1.5rem / 2rem, 600;
    - `page-title-desktop` 1.875rem / 2.25rem, 600;
    - `section-title` 1.125rem / 1.75rem, 600;
    - `body` 0.875rem / 1.25rem, 400;
    - `label` 0.875rem / 1.25rem, 500;
    - `small` 0.75rem / 1rem, 400.
- `html { font-size: 100% }`. No font size in `px` anywhere in `src/`.
- Field text stays `text-base md:text-sm` in `components/ui/field/control-classes.ts` and `components/ui/input/input.tsx`
  only.
- `Text` lives in `src/components/ui/text/text.tsx`, with no `index.ts` (ADR 00002).
- `npm test`, `npm run lint`, `npx tsc -b`, `npx prettier --check .` and `npm run build` pass at the end of every task.

## Review Focus

1. **A heading keeps its level after the move.** That covers the page title `h1`, the card title `h2`, the empty
   state's `titleAs`, and the dialog title. Tested in Task 2 for the empty state. Checked by role in the Task 3 sweep.
2. **The Field label still labels its control after becoming `Text tag="label"`.** Tested in Task 2.
3. **A raised browser font size grows text and controls without cutting anything off.** Checked in Edge in Task 4.
4. **The order of Tailwind's `md:` variant:** `md:text-page-title-desktop` has to win over `text-page-title` from
   768 px. Checked in Edge in Task 4, where the computed size is 30 px at 1280 px and 24 px at 320 px.
5. **Color classes such as `text-muted-foreground` sit next to size tokens on the same element.** Tailwind sorts them by
   namespace, so both must apply. Checked in Edge in Task 4, on the empty state's description.

---

### Task 1: Tokens, root rules and `Text`

**Files:**

- Modify: `src/index.css` (an `@theme` block with the tokens, and in `@layer base`: `html` 100% and `body` `text-body`)
- Create: `src/components/ui/text/text.tsx`, `text.test.tsx`, `text.stories.tsx`

**Interfaces:**

- Produces: the CSS classes `text-page-title`, `text-page-title-desktop`, `text-section-title`, `text-body`,
  `text-label` and `text-small`.
- Produces: `Text` from `@/components/ui/text/text`, with these props:
    - `variant?: 'page-title' | 'section-title' | 'body' | 'label' | 'small'`, default `'body'`;
    - `tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'div' | 'dt' | 'dd'`, default `'p'`, together with
      `htmlFor?: never`;
    - or `tag: 'label'` with `htmlFor?: string`;
    - plus `HTMLAttributes<HTMLElement>` and `ref?: Ref<HTMLElement>`.

    The classes are `textVariants({ variant })` merged with `className`. `page-title` maps to
    `'text-page-title md:text-page-title-desktop'`.

- Produces: `type TextTag`, `type TextVariant`.

- [ ] **Step 1: Write the failing tests** `text.test.tsx`

```tsx
test('is a paragraph of body text by default', ...)          // getByText('Fresh apples') tagName 'P', toHaveClass('text-body')
test('renders the chosen tag', ...)                           // tag="h2" variant="section-title" → getByRole('heading', { level: 2, name: 'Details' }) toHaveClass('text-section-title')
test('page title grows from 768 px', ...)                     // toHaveClass('text-page-title', 'md:text-page-title-desktop')
test('a label names its control through htmlFor', ...)        // <Text tag="label" variant="label" htmlFor="q">Search</Text><input id="q" /> → getByLabelText('Search') is the input
test('passes className, id and aria attributes on', ...)      // className="text-muted-foreground" id="hint" aria-live="polite" → all present, text-body kept

void (() => (
    <>
        {/* @ts-expect-error htmlFor only on label */}
        <Text tag="p" htmlFor="q">x</Text>
        {/* @ts-expect-error not an allowed tag */}
        <Text tag="section">x</Text>
        {/* @ts-expect-error not a Figma style */}
        <Text variant="huge">x</Text>
    </>
));
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/components/ui/text`. Expected: fails, because `text.tsx` doesn't exist.

- [ ] **Step 3: Implement.** Add the tokens and root rules to `index.css`. Implement `text.tsx` as in Interfaces. Add a
      `Ramp` story with one row per Figma style, using the samples from the Figma table: "Edit product", "Details", "Fresh
      and crisp apples", "Category" and "Showing 1-10 of 18 products".

- [ ] **Step 4: Run and see them pass**

Run: `npx vitest run src/components/ui/text && npx tsc -b`. Expected: 5 passed. `tsc` passes, with every
`@ts-expect-error` used.

- [ ] **Step 5: Check**

Run: `npm run build && grep -o "\.text-section-title{[^}]*}" dist/assets/*.css`. Expected: the rule sets `font-size`,
`line-height` and `font-weight`. Then lint and Prettier pass.

---

### Task 2: Move `components/ui` onto the tokens and `Text`

**Files (modify):**

- `button/button-base.ts`: `text-sm font-medium` → `text-label`
- `badge/badge.tsx`: `text-xs` → `text-small`
- `tooltip/tooltip.tsx`: `text-xs` → `text-small`
- `alert/alert.tsx`: remove `text-sm`, because it's the body default
- `table-header-cell/table-header-cell.tsx`: `text-sm font-medium` → `text-label`
- `field/field.tsx`:
    - `labelVariants` base becomes `''`;
    - the label becomes `<Text tag="label" variant="label" htmlFor={id} className={labelVariants(…)}>`;
    - the hint becomes `<Text id={hintId} className="text-muted-foreground">`
- `field/field-error.tsx`: `<Text id={id} variant="label" className="flex gap-1 text-destructive">`
- `price-range/price-range.tsx`:
    - the label span becomes `<Text tag="span" variant="label" id={id}>`;
    - remove `text-sm` from the dash span
- `pagination/pagination.tsx`: the label becomes
  `<Text tag="label" variant="body" htmlFor={pageSizeId} className="whitespace-nowrap text-muted-foreground">`
- `empty-state/empty-state.tsx`:
    - the code becomes `<Text tag="span" variant="page-title" className="rounded-md bg-highlight …">`;
    - the title becomes `<Text tag={titleAs} variant="section-title">`;
    - the description becomes `<Text className="text-muted-foreground">`
- `confirm-dialog/confirm-dialog.tsx`:
    - the title class is `text-section-title`;
    - the description keeps only `text-muted-foreground`
- `toast/toast.tsx`:
    - the wrapper drops `text-sm`;
    - the title class is `text-label`
- Create: `field/field.test.tsx`, `empty-state/empty-state.test.tsx`

**Interfaces:**

- Consumes: `Text` and the token classes (Task 1).

- [ ] **Step 1: Write the tests.** They describe behavior that must survive the move (characterization):

```tsx
// field.test.tsx
test('the label names the control, and the hint and error describe it', ...)
// <Field label="Title" hint="Shown in the list" error="Enter a title"><Input /></Field>
// → getByLabelText('Title') is the input; toHaveAccessibleDescription(/Shown in the list/) and /Enter a title/
test('a label that is visible only to screen readers still names the control', ...)  // labelVisibility="never" → getByLabelText('Title')

// empty-state.test.tsx
test('the title is a heading at the level asked for', ...)    // titleAs="h1" → getByRole('heading', { level: 1, name: 'Page not found' }); default → level 2
test('shows the code and the description', ...)               // code="404" → getByText('404'); getByText(description)
```

- [ ] **Step 2: Run them.** Run: `npx vitest run src/components/ui/field src/components/ui/empty-state`. Expected:
      they pass, because they describe today's behavior. As a negative control, break the label's `htmlFor` and confirm
      that the Field test fails.

- [ ] **Step 3: Make the changes** listed under Files.

- [ ] **Step 4: Run and see them pass.** Run: `npx vitest run && npx tsc -b`. Expected: everything passes.

- [ ] **Step 5: Check.** Run lint and Prettier. Expected: they pass.

---

### Task 3: Move layouts and features, and sweep

**Files (modify):**

- `components/layouts/app-header/app-header.tsx`:
    - the app-name link `text-lg font-semibold` → `text-section-title`;
    - the initials `text-sm font-medium` → `text-label`;
    - the user name span drops `text-sm`
- `components/layouts/page-header/page-header.tsx`:
    - the back link `text-sm font-medium` → `text-label`;
    - the `h1` becomes `<Text tag="h1" variant="page-title" className="min-w-0 wrap-break-word">`
- `features/products/components/product-card/product-card.tsx`: the `h2` becomes
  `<Text tag="h2" variant="section-title" className="min-w-0 wrap-break-word">`
- `features/products/components/details-row/details-row.tsx` and `product-table-row/product-table-row.tsx`: remove
  `text-sm`
- `components/ui/icons/icons.stories.tsx`: remove `text-sm`

- [ ] **Step 1: Write the sweep check, and run it to see it fail.**

    Run: `grep -rnE "\b(text-(xs|sm|lg|xl|2xl|3xl)|font-(medium|semibold|bold))\b" src --include=*.tsx --include=*.ts | grep -v "md:text-sm"`.

    Expected now: matches in the files above. `md:text-sm` is the field text and is excluded. Field text's `text-base`
    isn't in the pattern.

- [ ] **Step 2: Make the changes.**
- [ ] **Step 3: Run the sweep again.** Expected: no matches.
- [ ] **Step 4: Run** `npx vitest run && npx tsc -b && npm run lint && npx prettier --check . && npm run build`.
      Expected: everything passes.

---

### Task 4: Verify in Edge

**Files:** none in the repo. A scratch Playwright script drives Storybook.

- [ ] **Step 1: Run the accessibility scan** on every story at 320 and 1280 px. Expected: 0 violations apart from axe's
      page-level "region" rule.
- [ ] **Step 2: Check sizes at the default 16 px**, by computed style:
    - the `Text` Ramp story at 320 px: page title 24 px, section title 18 px, body 14 px, label 14 px with weight 500,
      small 12 px;
    - at 1280 px: page title 30 px;
    - the empty state's description: 14 px, and its color is `--muted-foreground` (Review Focus 5).
- [ ] **Step 3: Check sizes with the browser's default font size at 20 px.** Use a persistent Edge profile whose
      `Preferences` set `webkit.webprefs.default_font_size` to 20.
    - Expected: body 17.5 px; page title 37.5 px at 1280 px; a default `Button` 55 px tall (2.75rem).
    - The page-header story's title isn't cut off: its `scrollWidth` is at most its `clientWidth`.
- [ ] **Step 4: Compare** the Ramp story with Figma node `64:96`, and the empty state with node `74:287`, by screenshot.
