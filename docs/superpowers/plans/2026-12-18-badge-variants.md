# Badge Variants and ProductStatusBadge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give `Badge` colour variants named like `Button`'s, with no product words in `components/ui`, and move the
product status rule into a new `ProductStatusBadge` in `features/products`.

**Architecture:**

- `components/ui/badge` gets seven colour variants, defaulting to `outline`. Two new colour tokens back the soft tones.
- `features/products/components/product-status-badge` maps a `ProductStatus` to a variant and a label.
- `ProductCard` and `ProductTableRow` use `ProductStatusBadge`. The category badge stays a plain `<Badge>`.

**Tech Stack:** React 19, Tailwind 4 (`@theme inline` tokens in `src/index.css`), class-variance-authority, `cn` from
`@/components/ui/cn/cn`, Storybook CSF factories (`preview.meta` / `meta.story`), Vitest with Testing Library
(`render`, `screen` from `@/testing/render`).

**Spec:** `docs/superpowers/specs/2026-12-18-badge-variants-design.md`

**Commits:** none. The decision-maker reviews and commits. "Check" replaces "Commit".

## Global Constraints

- No product words (`product`, `category`, `status`, `new`, `edited`, `session`) anywhere in `src/components/ui/badge/`,
  stories and comments included.
- Variant prop name is `variant`. Variant names, exactly: `outline` (default), `primary`, `secondary`, `destructive`,
  `success`, `info`, `warning`.
- Variant classes, exactly (written out in full, because Tailwind scans source as text):
    - `outline`: `text-foreground`
    - `primary`: `border-transparent bg-primary text-primary-foreground`
    - `secondary`: `border-transparent bg-secondary text-secondary-foreground`
    - `destructive`: `border-transparent bg-destructive-muted text-destructive`
    - `success`: `border-transparent bg-success-muted text-success`
    - `info`: `border-transparent bg-info-muted text-info`
    - `warning`: `border-transparent bg-warning-muted text-warning`
- Base classes unchanged:
  `inline-flex w-fit shrink-0 items-center rounded-md border px-2 py-0.5 text-small whitespace-nowrap`.
- New tokens: `--success-muted: var(--color-green-50)`, `--destructive-muted: var(--color-red-50)`.
- Status labels, exactly: `new` → `New` with `success`; `edited` → `Edited` with `info`.
- `features/` may import `components/ui`; `components/` may not import `features/` (lint enforces it).

## Review Focus

1. **The product card and the table row with no status:** no status badge is rendered (the `status && …` guard stays).
   Pinned by a test in Task 2.
2. **The category badge looks the same as before:** the default variant must produce today's `category` classes
   (`text-foreground` plus the base border). Pinned by a test in Task 1.
3. **A `className` from the caller still merges** (`cn(badgeVariants({ variant }), className)`), so the layout around a
   badge keeps working. Pinned by a test in Task 1.
4. **Stale call sites:** `variant="status"` or `variant="category"` left anywhere would be a type error. `npm run build`
   (which runs `tsc -b`) in Task 2 catches it.
5. **Tokens missing from `@theme inline`:** `bg-success-muted` would silently produce no colour. Checked by eye in
   Storybook in Task 1.

---

### Task 1: Badge colour variants and tokens

**Files:**

- Modify: `src/index.css` (`:root` block, `@theme inline` block, header comment)
- Modify: `src/components/ui/badge/badge.tsx`
- Modify: `src/components/ui/badge/badge.stories.tsx`
- Create: `src/components/ui/badge/badge.test.tsx`

**Interfaces:**

- Produces: `Badge(props: ComponentProps<'span'> & { variant?: BadgeVariant })`, exported from
  `@/components/ui/badge/badge`, where `BadgeVariant` is
  `'outline' | 'primary' | 'secondary' | 'destructive' | 'success' | 'info' | 'warning'`. Default `outline`.

- [ ] **Step 1: Write the failing test** in `src/components/ui/badge/badge.test.tsx`

```tsx
test('the default is outline: the base border and the normal text colour', () => {
    render(<Badge>label</Badge>);
    const badge = screen.getByText('label');
    expect(badge).toHaveClass('border', 'text-foreground');
    expect(badge).not.toHaveClass('border-transparent');
});

test('a soft tone uses its muted background and strong text', () => {
    render(<Badge variant="success">label</Badge>);
    expect(screen.getByText('label')).toHaveClass(
        'border-transparent',
        'bg-success-muted',
        'text-success',
    );
});

test('a className from the caller is kept', () => {
    render(<Badge className="ml-2">label</Badge>);
    expect(screen.getByText('label')).toHaveClass('ml-2');
});
```

- [ ] **Step 2: Run it and see the soft-tone test fail**

Run: `npx vitest run src/components/ui/badge/badge.test.tsx`
Expected: FAIL. TypeScript-only errors don't fail Vitest, so the `success` test fails on the missing classes.

- [ ] **Step 3: Add the tokens to `src/index.css`**

Add `--success-muted` after `--success`, and `--destructive-muted` after `--destructive`, in `:root`. Add
`--color-success-muted: var(--success-muted);` and `--color-destructive-muted: var(--destructive-muted);` in the same
places in `@theme inline`. Change the header comment: drop "`info` and `warning` aren't used yet".

- [ ] **Step 4: Replace the variants in `badge.tsx`**

Use the variant classes from Global Constraints, and set `defaultVariants: { variant: 'outline' }` (or a default in the
destructuring, as today). Rewrite the `variant` doc comment without product words. Suggested: "`outline` is the
default. `primary` and `secondary` match the buttons. `destructive`, `success`, `info` and `warning` are soft tones; the
text must carry the meaning, not only the colour."

- [ ] **Step 5: Run the tests and see them pass**

Run: `npx vitest run src/components/ui/badge/badge.test.tsx`
Expected: PASS, 3 tests.

- [ ] **Step 6: Replace the stories** in `badge.stories.tsx`

One story per variant, named `Outline`, `Primary`, `Secondary`, `Destructive`, `Success`, `Info`, `Warning`. Children
are neutral words such as `Label`, never product data.

- [ ] **Step 7: Check**

Run: `npm run lint` and `npx prettier --check src/components/ui/badge src/index.css`
Expected: no errors in these files. (Type errors in the two product files are expected until Task 2.)

Open `npm run storybook`, look at the seven Badge stories: each tone has a pale background and coloured text, and the
accessibility panel reports no contrast violation.

---

### Task 2: ProductStatusBadge and the call sites

**Files:**

- Create: `src/features/products/components/product-status-badge/product-status-badge.tsx`
- Create: `src/features/products/components/product-status-badge/product-status-badge.test.tsx`
- Create: `src/features/products/components/product-status-badge/product-status-badge.stories.tsx`
- Modify: `src/features/products/components/product-card/product-card.tsx:43`
- Modify: `src/features/products/components/product-table-row/product-table-row.tsx:36`
- Modify: `src/features/products/components/product-card/product-card.test.tsx`
- Modify: `src/features/products/components/product-table-row/product-table-row.test.tsx`

**Interfaces:**

- Consumes: `Badge` and its `variant` prop from Task 1; `ProductStatus` (`'new' | 'edited'`) from
  `src/features/products/model/product.ts`.
- Produces: `ProductStatusBadge({ status }: { status: ProductStatus })`, a named export.

- [ ] **Step 1: Write the failing tests** in `product-status-badge.test.tsx`

```tsx
test('a new product shows "New" in the success tone', () => {
    render(<ProductStatusBadge status="new" />);
    expect(screen.getByText('New')).toHaveClass('bg-success-muted');
});

test('an edited product shows "Edited" in the info tone', () => {
    render(<ProductStatusBadge status="edited" />);
    expect(screen.getByText('Edited')).toHaveClass('bg-info-muted');
});
```

The class check pins the status-to-tone mapping, which is the whole rule this component owns. Other colours are checked
in Storybook.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/features/products/components/product-status-badge`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `ProductStatusBadge`**

A lookup `Record<ProductStatus, { variant: 'success' | 'info'; label: string }>` with the values from Global
Constraints, rendering `<Badge variant={…}>{label}</Badge>`. A short doc comment: it marks a product created or edited
in this session.

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/features/products/components/product-status-badge`
Expected: PASS, 2 tests.

- [ ] **Step 5: Add the stories** in `product-status-badge.stories.tsx`

Two stories, `New` and `Edited`, following the import style of `product-card.stories.tsx` (preview path is
`'../../../../../.storybook/preview'`).

- [ ] **Step 6: Write the failing call-site tests**

In `product-card.test.tsx` and `product-table-row.test.tsx` (the table-row test renders the row inside a table, as its
existing tests do), add:

```tsx
test('an edited product shows the Edited badge', () => {
    render(<ProductCard product={apple} status="edited" onDelete={() => {}} />);
    expect(screen.getByText('Edited')).toBeInTheDocument();
});

test('a product with no status shows no status badge', () => {
    render(<ProductCard product={apple} onDelete={() => {}} />);
    expect(screen.queryByText('New')).not.toBeInTheDocument();
    expect(screen.queryByText('Edited')).not.toBeInTheDocument();
});
```

Run: `npx vitest run src/features/products/components/product-card src/features/products/components/product-table-row`
Expected: the "Edited" tests FAIL (today's text is lowercase `edited`).

- [ ] **Step 7: Switch the call sites**

In both files, replace `{status && <Badge variant="status">{status}</Badge>}` with
`{status && <ProductStatusBadge status={status} />}`. Leave `<Badge>{product.category}</Badge>` as it is.

- [ ] **Step 8: Run all checks**

Run: `npx vitest run`, `npm run lint`, `npm run build`, `npm run format:check`
Expected: all pass; no `variant="status"` or `variant="category"` left (`grep -rn 'variant="status"\|variant="category"' src`
prints nothing).

Open Storybook: `ProductCard` `New` / `Edited` and the table-row stories show a green "New" and a blue "Edited" badge;
the category badge looks as before.
