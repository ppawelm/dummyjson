# Card, TextLink and TableCell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `LinkProvider`, `TextLink`, `Card` and `TableCell` to `components/ui`, with no router in `ui` (ADR 00013),
and move the product components and the page header onto them.

**Architecture:**

- `components/ui` gets a link context. Its default is a plain `<a>`.
- `app/` provides an adapter around React Router's `Link`, from a new root route component, so every route has it.
- `TextLink` and `LinkButton` render whatever the context holds.
- `Card` and `TableCell` are styled elements that take `className` for layout.

**Tech Stack:** React 19.3.1, React Router 8.5.4 (data mode), Tailwind 4.3.5, class-variance-authority, `cn` from
`@/components/ui/cn/cn`, Vitest 5.1.2 with Testing Library and user-event.

**Spec:** `docs/superpowers/specs/2026-12-17-card-text-link-table-cell-design.md`, together with
`.ADL/00013-router-free-ui-links.md`.

**Commits:** none. The decision-maker reviews and commits. "Check" replaces "Commit".

**Refinements to the spec, decided here:**

1. **The provider goes in a new root route component, `app/root-layout.tsx`, not in `app-layout.tsx`.** Login and the
   not-found page sit outside `AppLayout` (`src/app/router.tsx`). With the provider in `AppLayout`, their links would
   reload the page.
2. **The image column's header stays a bare `<th scope="col">` with a screen-reader-only label.** `TableHeaderCell`
   takes visible text as `children: string`, and this header has no visible text, so its padding doesn't matter.
3. **Storybook gets one router, in `.storybook/preview.tsx`.** The preview's decorators wrap every story's own, and a
   router inside a router throws, so the stories' own `MemoryRouter` decorators go.

## Global Constraints

- No `react-router` import anywhere under `src/components/ui/`, stories included (ADR 00013). Lint enforces it.
- The address prop is `href`, on `TextLink`, on `LinkButton` and on the link component type.
- `TextLink` classes, exactly: `rounded-sm underline decoration-input underline-offset-4 hover:decoration-foreground
focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`. It has no size class.
- `Card` classes, exactly: `rounded-xl border bg-background p-4`. `tag` is `'div' | 'article' | 'section' | 'li'`, and
  defaults to `'div'`.
- `TableCell` classes, exactly: `p-2 first:pl-4 last:pr-4`. `TableHeaderCell` adds `first:pl-4 last:pr-4` to its own.
- Each component gets its own folder, with no `index.ts` (ADR 00002). Classes are merged with `cn`.
- `npm test`, `npx tsc -b`, `npm run lint`, `npx prettier --check . '!.superpowers/**'` and `npm run build` pass at the
  end of every task.

## Review Focus

1. **Ctrl+click and middle-click still open a new tab.** That holds if the adapter really is React Router's `Link`,
   with `href` passed as `to` and every other prop spread on. jsdom can't open tabs, so a reviewer checks
   `router-link.tsx` by reading it.
2. **A `ref` on `TextLink` or `LinkButton` reaches the `<a>`,** through the context component. Tested in Task 1.
3. **Every route has the provider: login, not-found, and the pages inside `AppLayout`.** Tested in Task 1 with the real
   `RootLayout`. The router check in Task 4 confirms `router.tsx` uses it.
4. **A link inside a heading keeps the heading's text size and weight.** The card title is a section title. `TextLink`
   adds no size class, so nothing should change. Checked in Edge in Task 4.
5. **A `className` from the caller wins over the defaults,** for example `rounded-md` over `rounded-sm` and `p-0` over
   `p-2`. That relies on `cn`'s merge rules. Tested in Task 1 for `TextLink` and in Task 3 for `TableCell`.

---

### Task 1: Link context, `TextLink`, and the router adapter

**Files:**

- Create:
    - `src/components/ui/link-provider/link-provider.tsx`
    - `src/components/ui/text-link/text-link.tsx`, `text-link.test.tsx`, `text-link.stories.tsx`
    - `src/app/router-link.tsx`
    - `src/app/root-layout.tsx`, `root-layout.test.tsx`
- Modify:
    - `src/app/router.tsx`: the top route gets `Component: RootLayout`.
    - `src/testing/render.tsx`: wraps in `MemoryRouter` and `LinkProvider component={RouterLink}`.
    - `.storybook/preview.tsx`: the same, as a global decorator.
    - Every story with its own `MemoryRouter` decorator drops it: `app-header`, `page-header`, `empty-state`,
      `link-button`, `product-card`, `product-table`, `product-table-row`.
    - `eslint.config.js`: a `no-restricted-imports` block for `src/components/ui/**` that forbids `react-router`, with
      the message "ADR 00013: components/ui doesn't import the router. Use TextLink or LinkButton with href; the app
      provides the router link."
    - `.ADL/00003-architecture-linter.md`: a dated note pointing to ADR 00013.

**Interfaces:**

- Produces, from `@/components/ui/link-provider/link-provider`:

    ```ts
    type LinkComponentProps = Omit<ComponentPropsWithRef<'a'>, 'href'> & {
        href: string;
    };
    type LinkComponent = ComponentType<LinkComponentProps>;
    function LinkProvider(props: {
        component: LinkComponent;
        children: ReactNode;
    }): JSX.Element;
    function useLinkComponent(): LinkComponent; // default: a plain <a>
    ```

- Produces: `TextLink(props: LinkComponentProps)` from `@/components/ui/text-link/text-link`.
- Produces: `RouterLink: LinkComponent` from `@/app/router-link`. It renders React Router's `Link` with `to={href}` and
  the rest of the props.
- Produces: `RootLayout()` from `@/app/root-layout`, which renders `<LinkProvider component={RouterLink}><Outlet />`.

- [ ] **Step 1: Write the failing tests**

```tsx
// text-link.test.tsx. Uses @testing-library/react's render directly for "no provider", and the helper otherwise.
test('without a provider it is a plain link with the link styles', ...)
// <TextLink href="/products/1">Apple</TextLink>
// → getByRole('link', { name: 'Apple' }) has href "/products/1",
//   and toHaveClass('underline', 'decoration-input', 'underline-offset-4')
test("the caller's className is added, and wins over the defaults", ...)
// className="text-label rounded-md" → has text-label and rounded-md, and doesn't have rounded-sm
test('a ref reaches the anchor', ...)
// const ref = createRef<HTMLAnchorElement>() → ref.current is the link element
test('with the router link, a click navigates on the client', ...)
// createMemoryRouter([{ path: '/', element: <LinkProvider component={RouterLink}><TextLink href="/next">Next</TextLink></LinkProvider> },
//                     { path: '/next', element: <p>Next page</p> }]) in <RouterProvider>
// → await user.click(link) → getByText('Next page'), and router.state.location.pathname is '/next'

// root-layout.test.tsx
test('every route under RootLayout gets client-side links', ...)
// createMemoryRouter([{ Component: RootLayout, children: [
//   { index: true, element: <TextLink href="/login">Log in</TextLink> },
//   { path: '/login', element: <p>Login page</p> } ] }])
// → click → getByText('Login page')
```

- [ ] **Step 2: Run the tests and watch them fail.** Run: `npx vitest run src/components/ui/text-link src/app`.
      Expected: they fail because the modules don't exist.
- [ ] **Step 3: Implement** `link-provider.tsx`, `text-link.tsx`, `router-link.tsx` and `root-layout.tsx`. Point
      `router.tsx`'s top route at `RootLayout`. Update the test helper and the Storybook preview, and remove the stories'
      own `MemoryRouter` decorators. Add the `TextLink` stories: Default; In a heading (section title); Back link (with the
      chevron icon, `text-label`).
- [ ] **Step 4: Run the tests and watch them pass.** Run: `npx vitest run && npx tsc -b`. Expected: everything passes.
      Then, as a negative control, render `<Outlet />` without the provider in `RootLayout`. The root-layout test must
      fail. Then restore the provider.
- [ ] **Step 5: Check the lint rule.** Add a throwaway file `src/components/ui/zz-lint-probe.tsx` that imports
      `react-router`.
    - Run: `npm run lint`. Expected: one error, with the ADR 00013 message.
    - Delete the file.
    - Run: `npm run lint`, Prettier and `npm run build`. Expected: they pass.

---

### Task 2: `LinkButton` uses the link context

**Files:**

- Modify: `src/components/ui/link-button/link-button.tsx`, `link-button.stories.tsx`.
- Modify the call sites, `to=` → `href=`:
    - `features/products/components/product-card/product-card.tsx`;
    - `features/products/components/product-table-row/product-table-row.tsx`;
    - `components/ui/empty-state/empty-state.stories.tsx`;
    - `components/layouts/page-header/page-header.stories.tsx`.
- Create: `src/components/ui/link-button/link-button.test.tsx`

**Interfaces:**

- Consumes: `useLinkComponent`, `LinkComponentProps` (Task 1).
- Produces: `LinkButton(props: Omit<LinkComponentProps, 'className'> & { className?: string; variant?: ButtonVariant;
size?: 'default' | 'compact' })`. Same defaults as now: `primary` and `default`.

- [ ] **Step 1: Write the failing tests**

```tsx
test('is a link to href, styled as a button', ...)
// <LinkButton href="/products/new">New product</LinkButton> → link with href "/products/new", toHaveClass('h-11')
test('takes the variant and size', ...)
// variant="outline" size="compact" → toHaveClass('border', 'h-8')
test('with the router link, a click navigates on the client', ...)
// the same pattern as TextLink's test
```

- [ ] **Step 2: Run the tests.** Expected: they fail. The props type has no `href`, so `tsc` fails, and the first test
      fails at run time because React Router's `Link` gets no `to`.
- [ ] **Step 3: Implement.** Replace the Router `Link` with `useLinkComponent()`, and update the call sites.
- [ ] **Step 4: Run** `npx vitest run && npx tsc -b && npm run lint`. Expected: everything passes, and
      `grep -rn "react-router" src/components/ui` finds nothing.

---

### Task 3: `Card` and `TableCell`

**Files:**

- Create:
    - `src/components/ui/card/card.tsx`, `card.test.tsx`, `card.stories.tsx`
    - `src/components/ui/table-cell/table-cell.tsx`, `table-cell.test.tsx`, `table-cell.stories.tsx`
- Modify: `src/components/ui/table-header-cell/table-header-cell.tsx`. Its base classes become
  `'h-10 px-2 text-left text-label first:pl-4 last:pr-4'`.

**Interfaces:**

- Produces: `Card(props: HTMLAttributes<HTMLElement> & { tag?: 'div' | 'article' | 'section' | 'li'; ref?:
Ref<HTMLElement> })`.
- Produces: `TableCell(props: ComponentPropsWithRef<'td'>)`.

- [ ] **Step 1: Write the failing tests**

```tsx
// card.test.tsx
test('is a div by default, with the card surface', ...)   // getByText parent: tagName 'DIV', toHaveClass('rounded-xl', 'border', 'bg-background', 'p-4')
test('renders the chosen tag', ...)                        // tag="article" aria-label="Apple" → getByRole('article', { name: 'Apple' })
test("adds the caller's layout classes", ...)              // className="flex flex-col gap-4" → has those and p-4
// type rule: {/* @ts-expect-error not an allowed tag */} <Card tag="span" />

// table-cell.test.tsx
test('is a table cell with padding', ...)                   // inside <table><tbody><tr> → getByRole('cell', { name: 'Apple' }) toHaveClass('p-2', 'first:pl-4', 'last:pr-4')
test("the caller's className wins", ...)                     // className="w-16 p-0" → has w-16 and p-0, and doesn't have p-2
```

- [ ] **Step 2: Run the tests and watch them fail.** Run: `npx vitest run src/components/ui/card
src/components/ui/table-cell`. Expected: they fail because the modules don't exist.
- [ ] **Step 3: Implement both components, and change `TableHeaderCell`.** The stories are: Card with sample content;
      and TableCell as a three-cell row in a table, which shows the outer padding.
- [ ] **Step 4: Run** `npx vitest run && npx tsc -b`. Expected: everything passes, with every `@ts-expect-error` used.

---

### Task 4: Move the product components and the page header, then verify

**Files (modify):**

- `features/products/components/product-card/product-card.tsx`:
    - `<Card tag="article" className="flex flex-col gap-4">`;
    - the title becomes `<TextLink href={generatePath(paths.productDetails, params)}>` inside the `Text` `h2`;
    - the `Link` import goes.
- `product-card-skeleton/product-card-skeleton.tsx`: `<Card aria-hidden className="flex flex-col gap-4">`.
- `product-table-row/product-table-row.tsx` and `product-table-row-skeleton/product-table-row-skeleton.tsx`:
    - every `td` becomes `TableCell`;
    - the first keeps `className="w-16"`, and the others drop their padding classes;
    - in the row, the title becomes a `TextLink`.
- `product-table/product-table.tsx`: the last header's `className="w-px pr-4"` becomes `"w-px"`. The image header stays
  a bare `th` (refinement 2).
- `components/layouts/page-header/page-header.tsx`: the back link becomes
  `<TextLink href={back.to} className="flex w-fit items-center gap-1 py-1 text-label">`. The `Link` import goes.
- Create:
    - `product-card/product-card.test.tsx`
    - `product-table-row/product-table-row.test.tsx`
    - `components/layouts/page-header/page-header.test.tsx`

**Interfaces:** consumes `TextLink`, `LinkButton` with `href`, `Card` and `TableCell` (Tasks 1–3).

- [ ] **Step 1: Write the tests.** They describe today's behavior, so they're written before the move:

```tsx
// product-card.test.tsx (fixture: { id: 1, title: 'Apple', category: 'groceries', price: 1.99, thumbnail: '' })
test('the title is a level-2 heading that links to the product', ...)
// getByRole('heading', { level: 2, name: 'Apple' }) contains getByRole('link', { name: 'Apple' }) with href '/products/1'
test('Edit links to the edit page and Delete calls onDelete', ...)
// getByRole('link', { name: 'Edit Apple' }) href '/products/1/edit'; click 'Delete Apple' → onDelete called with the product

// product-table-row.test.tsx: rendered in <table><tbody>
test('the title links to the product, and Edit to the edit page', ...)   // the same hrefs; getAllByRole('cell') has length 5

// page-header.test.tsx
test('the back link goes back, and the title is the page heading', ...)
// back={{ to: '/?page=2', label: 'Back to products' }} → link href '/?page=2'; getByRole('heading', { level: 1, name: 'Edit Apple' })
```

- [ ] **Step 2: Run them.** Run: `npx vitest run src/features src/components/layouts`. Expected: they pass on today's
      code. As a negative control, change the card title's path to `paths.editProduct`. The first card test must fail.
      Then restore the path.
- [ ] **Step 3: Make the changes** listed under Files.
- [ ] **Step 4: Run all the checks.** Run: `npx vitest run && npx tsc -b && npm run lint && npx prettier --check .
'!.superpowers/**' && npm run build`. Expected: everything passes.
- [ ] **Step 5: Run the sweeps.**
    - `grep -rn "react-router" src/components/ui` finds nothing.
    - `grep -rnE "rounded-xl border bg-background|decoration-input|py-2 pr-2 pl-4|py-2 pr-4 pl-2" src/features
src/components/layouts` finds nothing.
    - `grep -n "RootLayout" src/app/router.tsx` finds one match.
- [ ] **Step 6: Check in Edge**, using the Storybook scratch helper.
    - **Accessibility:** axe on every story at 320 and 1280 px. Expected: 0 violations, apart from the page-level
      "region" rule.
    - **Product card story:**
        - the title link's computed `font-size` is 18 px and its `font-weight` 600 (Review Focus 4);
        - its `text-decoration-line` is `underline`, and its decoration color is `--input`.
    - **Page header story:** the back link is 14 px, weight 500, and underlined.
    - **Screenshots:** the product card, the table row and the page header, compared with Figma nodes `75:608`, `75:435`
      and `74:432`.
