---
status: proposed # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-17 # when the record was last updated
decision-makers: pawel
---

# 00009. Which UI component library and component documentation tool to use

## Context and Problem Statement

[ADR 00002](00002-application-architecture-and-directory-structure.md) reserved `src/components/ui` for shared UI
components and left open what they're built from. It's needed now because every page needs buttons, form fields, a
confirmation dialog and toasts, and Tailwind CSS isn't installed yet.

Which library should the shared UI components be built on, and which tool should document them?

## Requirements

From the brief:

- Tailwind CSS, with responsive layouts for mobile and desktop.
- A responsive table or cards, with loading, empty and error states.
- Labeled form fields, with validation messages tied to them.
- A notification after create, update and delete, and a confirmation before delete.
- Everything works with a keyboard.
- "Visual polish is less important than meeting the requirements, correctness, and the clarity of your implementation."
  The author must be able to explain all of the code.

From the decision-maker (2026-12-16):

- The library must support Tailwind CSS.
- Components are documented in a tool. The decision-maker's pick is **Storybook**.
- Styling is **mobile-first**.

From earlier records:

- It works with Vite 8, React 19, TypeScript 6.0 and ESLint 10 (ADR 00001).
- Components live in `src/components/ui`, in kebab-case files, with no `index.ts` files (ADR 00002).
- `components/` can't import from `lib/`, `config/` or `features/`
  ([ADR 00003](00003-architecture-linter.md)).

Inferred, not stated:

- _(inferred)_ Mobile-first means that unprefixed Tailwind classes style the smallest screen, and `sm:`, `md:` and up
  only add to them. This is how Tailwind's own docs define it.
- _(inferred)_ Main touch targets are at least 44 by 44 px on small screens. That's WCAG 2.2's AAA level (2.5.5). The AA
  minimum is 24 by 24 px (2.5.8).
- _(inferred)_ Storybook is a development tool. The app builds, runs and passes its tests without it.

## Open Questions

1. **Is dark mode in scope?** The brief doesn't ask for it. The Vite scaffold's `index.css` has some, but it's replaced
   when Tailwind is set up.
   _Answer (2026-12-16), used for the demo: no, light only. It can be added later by giving the color roles dark values._
2. **Which components get stories?** Feature components need fake data, so documenting them costs more.
   _Answer (2026-12-16), used for the demo: only `src/components/`. That's the part meant for reuse._
3. **Which Storybook story format?** The current one, CSF 4, needs a small exception in our lint rules (see
   [Storybook and our lint rules](#storybook-and-our-lint-rules)). CSF 3 doesn't, but Storybook 11's docs say it "will be
   removed in a future version".
   _Answer (2026-12-16), used for the demo: CSF 4, with the exception._
4. **Do stories also run as tests?** Storybook's Vitest addon can do that in a real browser, including accessibility
   checks, but it needs Playwright's Chromium.
   _Answer (2026-12-16), used for the demo: left to the testing record. Until then, the accessibility addon only reports problems
   in its panel. It doesn't fail a build._
5. **Can feature components restyle UI components?** See
   [Who can use Tailwind classes](#who-can-use-tailwind-classes).
   _Being considered, not confirmed: no. They only use the props a component offers._

## Considered Options

### Component library

- **A. shadcn/ui on Base UI**. Its command-line tool copies the component source into the repo. Base UI, an npm package,
  handles behavior such as focus and keyboard support.
- **B. shadcn/ui on Radix**. The same, on the older of its base libraries.
- **C. HeroUI 3**. Ready-made components in an npm package, built on Tailwind 4 and React Aria.
- **D. daisyUI 5 with native HTML elements**. A Tailwind plugin with CSS classes only. We'd write the React components.
- **E. Headless UI 2 with Sonner**. Unstyled components from the Tailwind team, styled by us. Sonner adds the toast.
- **F. Another unstyled library, styled by hand**: Base UI or React Aria Components.
- **G. Mantine or MUI**. Complete libraries with their own styling systems.
- **H. PrimeReact 11**. Works like A, with Tailwind components copied into the repo, but the packages under them need a
  paid or free license.

A to E were tried in throwaway copies of this repo. Each got the same small screen: a text field with an error, a
category select, a delete button with a confirmation dialog, and a toast.

|                                    | A. shadcn, Base UI              | B. shadcn, Radix          | C. HeroUI             | D. daisyUI           | E. Headless UI            |
| ---------------------------------- | ------------------------------- | ------------------------- | --------------------- | -------------------- | ------------------------- |
| Version (npm, 2026-12-16)          | CLI 4.24.1, Base UI 1.9.0       | CLI 4.24.1, Radix 1.8.4   | 3.2.9                 | 5.8.3                | 2.2.10, Sonner 2.0.8      |
| Styled with Tailwind 4             | Yes, classes in our files       | Yes, classes in our files | Yes, in the package   | Yes, by class name   | Yes, classes in our files |
| JavaScript added (gzip)            | 44 kB, or 69 kB (custom select) | 39 kB                     | 93 kB (custom select) | **under 1 kB**       | 29 kB                     |
| Total CSS (gzip)                   | 11 kB                           | 9 kB                      | 44 kB                 | 10 kB                | **3 kB**                  |
| Dialog focus and keyboard handling | Base UI                         | Radix                     | React Aria            | Browser's `<dialog>` | Headless UI               |
| Toast                              | Included                        | Through Sonner            | Included              | Written by hand      | Through Sonner            |
| Where the component code lives     | Our repo                        | Our repo                  | npm package           | Our repo             | Our repo                  |
| Passes our import rules            | Yes                             | Not checked               | Yes                   | Yes                  | Yes                       |
| Other lint errors                  | 5 (`react-refresh`)             | Not checked               | None                  | None                 | None                      |

The JavaScript figure is compared with the same app without the screen. HeroUI has no native select, so A was measured
with both kinds. A's CSS covers the 16 components installed in that copy, and B's covers 8. D and E only
have the CSS for this one screen, and E's styling was minimal.

F and G weren't tried. F is A without the ready-made styling. G was ruled out by its docs, and H by its license (see below).

#### What we'd build with Headless UI

About 13 components, against copying them ready-made with A or B:

| Component                                                | From Headless UI                             | Left for us                                   |
| -------------------------------------------------------- | -------------------------------------------- | --------------------------------------------- |
| Button, input, textarea, select                          | Yes, unstyled                                | Classes and variants                          |
| Form field                                               | Links the label and description to the input | A wrapper that shows the error                |
| Delete confirmation                                      | `Dialog` with `role="alertdialog"`           | Layout and buttons                            |
| Toast                                                    | No                                           | Styling Sonner. The only one that needs logic |
| Card, table, pagination, loading, empty and error states | No                                           | Markup and classes                            |

The last row isn't a gap compared with shadcn/ui. Its card, table, pagination, skeleton and empty state are plain styled
markup too, already written.

#### How updates work

With A, B and E, a component has two layers that update differently:

| Layer                                         | Where it lives                              | How it updates                |
| --------------------------------------------- | ------------------------------------------- | ----------------------------- |
| Behavior: focus, keyboard, ARIA               | npm package (Base UI, Radix or Headless UI) | A normal npm version bump     |
| Look and structure: classes, variants, markup | `src/components/ui`                         | By hand, only when we want it |

- For shadcn/ui, `npx shadcn add button --diff` shows what changed upstream, and `--overwrite` replaces our file,
  including our own edits.
- A breaking change in the npm package can mean fixing the copied files. TypeScript catches renamed props, but not renamed
  data attributes inside Tailwind classes.
- C (HeroUI) updates entirely through npm, in exchange for less control over the styling.
- With A, B and E, we can fix a bug in our own layer right away. With C, a bug in a component waits for a HeroUI release
  or needs a workaround. The same is true of the behavior layer in A, B and E.

### Documentation tool

|                       | 1. Storybook                 | 2. Ladle                       | 3. React Cosmos                | 4. None |
| --------------------- | ---------------------------- | ------------------------------ | ------------------------------ | ------- |
| Version, release date | 11.0.6, 2026-12-16           | 5.1.1, 2025-11-04              | 7.5.1, 2026-12-07              |         |
| Works with our Vite 8 | **Yes, tested**              | Brings its own Vite 6          | Allowed by its peer range      |         |
| Generated props docs  | Yes, from types and comments | Not mentioned on the page read | Not mentioned on the page read |         |
| Phone-size preview    | Yes, 320 px and up           | Not checked                    | Yes                            |         |
| Accessibility checks  | Yes, official addon (axe)    | Not checked                    | Not checked                    |         |

### Who can use Tailwind classes

The decision-maker's idea, not decided yet: feature components shouldn't need to know how a UI component looks. They'd
choose from the props it offers, such as variants and a few spacing values, and the Tailwind classes would stay in
`src/components`.

|                                                   | 1. No rule | 2. No restyling of components | 3. No classes in features |
| ------------------------------------------------- | ---------- | ----------------------------- | ------------------------- |
| `<Button className="...">` in a feature           | Allowed    | Not allowed                   | Not allowed               |
| `<div className="flex gap-4">` in a feature       | Allowed    | Allowed                       | Not allowed               |
| Layout components needed (`Stack`, `Grid`, `Box`) | No         | No                            | Yes                       |

**3 is the closest to the idea.** It fits Tailwind, whose docs also map props to classes inside a component:

```tsx
const gaps = { sm: 'gap-2', md: 'gap-4', lg: 'gap-6' };

export function Stack({
    gap = 'md',
    children,
}: {
    gap?: keyof typeof gaps;
    children: ReactNode;
}) {
    return <div className={`flex flex-col ${gaps[gap]}`}>{children}</div>;
}
```

The class names have to be written in full. Tailwind scans the source as plain text, so it wouldn't find `gap-${gap}`.

- Good, because a component looks the same everywhere, and its look changes in one place.
- Good, because the mobile-first rules only have to be followed in `src/components`.
- Good, because Storybook can show every look a component has.
- Bad, because a new look or layout needs a change in `src/components` first, even if only one page uses it.
- Bad, because layout components can collect props until they're Tailwind with other names. To avoid that, keep the list of
  values short, and add a named component when a layout doesn't fit.

With 2 or 3, two more rules would follow:

- Breakpoints stay inside components. For example, a `FilterBar` stacks on phones and becomes a row on desktop, instead of
  features passing a value per screen size.
- UI components don't set their own outer margins. The layout around them sets the spacing.

**Enforcing it.** ESLint's built-in `no-restricted-syntax` can report `className` and `style` in `src/features` and
`src/app`. Versions for 2 and 3 were both tried in a throwaway copy and reported what they should. Neither catches props
passed with a spread, such as `<Button {...props}>`.

**Effect on the library choice.** It narrows the gap between A and E:

- With A, the copied components accept `className`. Removing it from each file would make upstream changes harder to
  compare, so the lint rule would do the work.
- With E, we write the components, so they can leave `className` out, and TypeScript rejects it too.

## Recommendation

**Option A, shadcn/ui on Base UI, documented in Storybook 11.**

Why shadcn/ui on Base UI:

- **It's Tailwind all the way down.** The classes are in our own files, so making a component mobile-first is an edit, not
  an override.
- **It covers what the brief asks for**: fields with errors, confirmation dialog, toast, table, card, skeleton, empty
  state and pagination.
- **The hard parts are maintained by someone else.** Focus, keyboard and ARIA handling come from Base UI and get fixes
  through npm.
- **It fits our structure.** It writes kebab-case files to `src/components/ui`, with direct imports. Since September 2026
  its components import `cn` from a package rather than `lib/utils`, which our import rules would have rejected.
- **It's a real candidate for Storybook.** With the code in our repo, there's something of our own to document.

The main cost: **the team maintains the copied code.** The 16 components in the test came to about 1,400 lines. When
shadcn/ui improves or fixes a component, nothing updates by itself. Someone has to notice, compare it with our version and
merge it by hand, and that gets harder the more we've changed the file. So only add a component when a page needs it.

The other side of it: **the team doesn't have to wait for the library's author.** A bug in the copied code can be fixed
in our repo the same day. This doesn't cover bugs inside Base UI, which still need a new release or a workaround.

Why Storybook: I looked for something better and didn't find it. It's the only one tested here with Vite 8 and
Tailwind 4, it generates the props docs, and its phone-size preview supports the mobile-first goal directly. It's a
heavy tool for about a dozen components, though. If time runs short, stories are the first thing to cut, since the brief
doesn't ask for them.

Why not the others:

- **B (Radix)** is close. It's mature and still fully supported by shadcn/ui. But Base UI has been shadcn/ui's
  default since July 2026, and the toast on Radix needs two more packages, `sonner` and `next-themes`. **Choose B if
  the team already knows Radix well**, since it maintains the code built on it.
- **C (HeroUI)** means the least code to own, and updates come through npm. It adds about twice the JavaScript and four
  times the CSS. Storybook would mostly repeat HeroUI's own docs. **Choose C if owning less code matters most.**
- **D (daisyUI)** adds by far the least JavaScript, and the browser's `<dialog>` does a lot. But the toast and the links between
  fields and their errors would be our own code. **Choose D if you'd rather write a few simple components yourself.**
- **E (Headless UI)** is close too. It's smaller than A, needs no lint exception for components, and all the code is
  ours. But we'd write about 13 components instead of adapting ready-made ones, and the brief puts correctness ahead of
  polish. **Choose E if the team would rather maintain a small set of its own components than merge changes from shadcn/ui.**
- **F (another unstyled library)** has E's work, without being made for Tailwind.
- **G (Mantine, MUI)** brings a second styling system. Mantine recommends CSS modules. MUI needs its CSS layers ordered
  so that Tailwind can override it.
- **H (PrimeReact)** is ruled out by the decision-maker: with AI tools able to write and adapt UI components, paying for
  them doesn't make sense. The free license doesn't change that, because a team that grows past its limits has to pay.

### Proposed setup

```text
.storybook/
  main.ts                     finds src/components/**/*.stories.tsx
  preview.tsx                 loads src/index.css, opens at 320 px, turns on generated docs
components.json               settings for the shadcn command
src/
  index.css                   Tailwind and the theme colors
  components/ui/
    button.tsx
    button.stories.tsx        next to its component, like the tests
```

Mobile-first rules:

- Unprefixed classes are for phones. Larger screens are added with `sm:`, `md:` and `lg:`. Avoid the `max-*` variants.
- Stories open at Storybook's smallest size (`mobile1`, 320 px). Components whose layout changes also get a desktop story.
- **Make the controls bigger on phones.** shadcn/ui's default button and input are 32 px high (`h-8`). That passes
  WCAG AA but is small for touch. Use `h-11 md:h-8` (44 px on phones).
- The product list is cards on phones and a table from `md:` up. shadcn/ui's table only scrolls sideways.

Other details:

- Use the native select for categories. It opens the phone's own picker and saves about 25 kB.
- Run `npx shadcn eject` after setup. Otherwise the `shadcn` command-line package stays a dependency of the app, for one
  CSS file.
- The default theme loads the Geist font. Drop it for the system font unless it's wanted.

### Storybook and our lint rules

Both were tested with this repo's ESLint config:

- **Stories import `.storybook/preview`**, which is how CSF 4 works. ADR 00003's rules reject that import. An exception
  for `*.stories.tsx` files fixes it, and the same import from `src/app` still fails.
- **`react-refresh/only-export-components`** reports 5 errors in shadcn/ui's button, badge and toast, because they export
  more than components. Switch the rule off for `src/components/ui`. It only affects hot reloading.

The exception adds to ADR 00003 without changing its decision, so that record would get a marked note.

## Decision Outcome

_Pending the decision-maker's choice._ They want to see option A built before choosing it or trying another library.

**The demo** (2026-12-16) is on the `demo/shadcn-basics` branch. It has Tailwind, Storybook, and every component from the
Figma sketches: 19 shared ones in `src/components`, and 8 for products in `src/features/products`.

What it showed:

- **Base UI is only used for the dialog and the toast.** Those are the parts with difficult focus and screen-reader
  behavior. Button is a plain `<button>`, because Base UI added little there.
- **Little of shadcn/ui's own code is left.** Matching Figma meant rewriting most classes, and several components are our
  own. `npx shadcn add button --diff` showed nearly the whole file as different.
- **Each component has its own folder**, such as `components/ui/button/button.tsx` (decision-maker's choice). The shadcn
  command expects `components/ui/button.tsx`, so it no longer finds our files, and new components have to be moved by hand.
- **`Field` is ours.** It links the label, hint and error to the control. shadcn/ui's version leaves that to each form.
- **Product components have stories too**, unlike the answer to question 2. They only take props, so they needed no fake
  API. To be confirmed.

Checked in Edge, at 320 and 1280 px:

- No accessibility violations in any of the 88 stories.
- The dialog keeps focus inside, Escape closes it, and focus returns to the button. It stays open while a request runs.
- Toasts are announced, close after 4 seconds, wait while focused, and can be reached with F6.
- A pending button ignores clicks, Enter and Space, and keeps the keyboard focus.
- Controls are 44 px high on phones and 40 px from `md:` up, as in Figma, not the 32 px proposed above.

**Changes since the demo** (2026-12-17):

- **Button gained `secondary`, and `ghost` is only for icon buttons.** Ghost has no background or border, so with a text
  label it looks like plain text. Both were designed in Figma first.
- **Icons come from one module** under the Figma names ([ADR 00010](00010-icons.md)).
- **Button is split into `Button` and `IconButton`** (built 2026-12-17, as in Figma). `IconButton` takes an icon and a
  required `label`, which is both its accessible name and its tooltip text. Pagination's page numbers aren't icons,
  so they use a `square` size of `Button`. `IconButton` has no `disabled`: `aria-disabled` blocks clicks but keeps
  focus and the tooltip, and a blocked `IconButton` still reacts to the mouse, so the tooltip opens.
- **Base UI's Tooltip, with its Arrow part, is on every `IconButton`** (built 2026-12-17). This makes it the third
  Base UI part, after the dialog and the toast. Base UI's docs say tooltips are "visual labels only" and are "disabled
  on touch devices". So an icon button's icon must be clear on its own, and its name never depends on the tooltip.
  It was built test-first on the setup in [ADR 00011](00011-component-and-integration-tests.md).

### Consequences

_To be confirmed once an option is chosen. For the recommended option:_

- Good, because components can be changed directly, without overriding a library's styles.
- Good, because focus and keyboard behavior is maintained in Base UI.
- Good, because every shared component can be seen on its own at phone size.
- Good, because the team can fix bugs in the copied code without waiting for a library release.
- Bad, because the team maintains the copied code, and has to compare and merge upstream changes by hand.
- Bad, because Base UI adds about 45 kB of JavaScript (gzip) to pages that use it.
- Bad, because Storybook adds packages, config and a second thing to keep working.
- Neutral, because the `@/` alias has to be repeated in the root `tsconfig.json`. The shadcn command fails without it.

### Confirmation

_To be confirmed once an option is chosen. For the recommended option:_

- `npm run lint` and `npm run build` pass with the components and stories in place.
- `npm run storybook` starts, and `npm run build-storybook` finishes. Every file in `components/ui` has a story.
- Storybook's accessibility panel shows no violations for any story.
- At 320 px, no page scrolls sideways, and main buttons and inputs are at least 44 px high.
- The delete dialog works with only a keyboard: focus moves in, Escape closes it, and focus returns to the button.
- Searching `src/` for `max-sm:`, `max-md:` and `max-lg:` finds nothing.

## Pros and Cons of the Options

### A. shadcn/ui on Base UI

- Good, because each component's look and structure is in our repo, so we can change or fix it ourselves.
- Bad, because its behavior isn't. It comes from the `@base-ui/react` package, so a bug there needs a release or a workaround.
- Good, because Base UI follows the WAI-ARIA Authoring Practices and manages focus, according to its docs.
- Good, because shadcn/ui's own team made it the default on 2026-07-02, and writes: "Starting something new? We recommend
  Base UI." They say projects created on their site pick it over Radix 2 to 1.
- Good, because the 16 components tested passed our import rules and type-checked without changes.
- Neutral, because Base UI's 1.0 is a year old (2025-12-11). Its last release was 1.9.0, on 2026-10-09.
- Bad, because fixes to the copied layer have to be pulled in by hand.
- Bad, because it adds several small packages: `class-variance-authority`, `cn`, `lucide-react` and `tw-animate-css`. `cn`
  is new and still at 0.5.2.

### B. shadcn/ui on Radix

- Good, because it has the same structure as A, and shadcn/ui says Radix "is not being deprecated".
- Good, because it was slightly smaller in the test.
- Bad, because shadcn/ui's newer toast isn't available for it, so it uses Sonner, which brings in `next-themes`.
- Bad, because shadcn/ui recommends Base UI for new projects.

### C. HeroUI 3

- Good, because it's built for Tailwind 4 and React 19, and React Aria handles accessibility.
- Good, because there's little code to own, and no lint exceptions were needed for components.
- Bad, because it was the largest: 93 kB of JavaScript and 44 kB of CSS.
- Bad, because changing a component's look means overriding its named classes, such as `.alert-dialog__dialog`.

### D. daisyUI 5 with native elements

- Good, because it adds almost no JavaScript.
- Good, because native elements are easy to explain.
- Bad, because it's CSS only. Field wiring, the toast and its screen-reader announcements are ours to write and test.
- Bad, because class names such as `btn` and `modal-box` are a second vocabulary next to Tailwind's.

### E. Headless UI 2 with Sonner

- Good, because it's made by the Tailwind team, "to integrate beautifully with Tailwind CSS".
- Good, because there's no code in the repo that we didn't write, and Storybook would document our own work.
- Good, because it's smaller than A: 29 kB of JavaScript, including Sonner.
- Good, because `Field` links the label and description to the input, and `Dialog` supports `role="alertdialog"`.
- Neutral, because it has no component for field errors. `Description` can hold the message.
- Bad, because we'd design and write about 13 components, with no ready-made styling to start from.
- Bad, because it has no toast, so it needs a second library.
- Bad, because it's updated slowly. 2.2.10 (2026-04-07) is its only stable release in 2026.

### F. Another unstyled library, styled by hand

- Good, because Base UI and React Aria Components both work with Tailwind through `className`.
- Good, because Base UI has its own toast, so it wouldn't need Sonner.
- Bad, because every component still has to be styled, as in E.

### G. Mantine or MUI

- Good, because they have the most components.
- Bad, because Tailwind becomes the second styling system instead of the main one.
- Neutral, because MUI documents a Tailwind 4 setup, so it can be made to work.

### H. PrimeReact 11

- Good, because it has more than 50 components written in Tailwind, added with the same `shadcn` command as A.
- Good, because the Tailwind setup includes a toast, a dialog and a select.
- Bad, because it's no longer open source. Version 11 (2026-07-15) replaced the MIT license with a commercial one, at $599
  per developer (launch price, $799 from 2027).
- Bad, because the free Community License is only for individuals, and for organizations with fewer than 5 developers, fewer
  than 10 employees and under $1 million in revenue. It has to be renewed every year.
- Bad, because it needs a license key, and may show a notice without one.
- Bad, because everyone who builds on our own components would need a seat too. The license says a wrapper or design
  system doesn't remove the requirement.
- Bad, because its components import `@/lib/utils`, which our import rules reject.
- Neutral, because version 10 is still MIT, but it only gets security fixes, and its Tailwind guide is written for an older
  Tailwind setup.

### Documentation tools

- **Storybook**: good, because it's the most complete and uses our Vite config, so Tailwind worked without extra setup.
  Bad, because it's the heaviest. Version 11 is also new, so many examples online are for older versions.
- **Ladle**: good, because it's small and reads similar story files. Bad, because it depends on Vite 6, while our
  `@vitejs/plugin-react` needs Vite 8. It also hasn't had a release in 13 months.
- **React Cosmos**: good, because it's maintained and has phone-size previews. Bad, because it's built for trying out
  components more than for documenting them.
- **None**: good, because there's nothing to set up, and the brief doesn't ask for it. Bad, because it doesn't meet the
  decision-maker's requirement.

## More Information

Sources read on 2026-12-16:

- shadcn/ui: [Introduction](https://ui.shadcn.com/docs), [Vite](https://ui.shadcn.com/docs/installation/vite),
  [components.json](https://ui.shadcn.com/docs/components-json), [CLI](https://ui.shadcn.com/docs/cli) (partly),
  [Toast](https://ui.shadcn.com/docs/components/base/toast) (partly), [Changelog](https://ui.shadcn.com/docs/changelog)
  and [Base UI as the Default](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default).
- Base UI: [Accessibility](https://base-ui.com/react/overview/accessibility),
  [Styling](https://base-ui.com/react/handbook/styling) (partly) and
  [Releases](https://base-ui.com/react/overview/releases) (partly).
- HeroUI: [Introduction](https://heroui.com/docs/react/getting-started),
  [Quick Start](https://heroui.com/docs/react/getting-started/quick-start), and parts of the
  [AlertDialog](https://heroui.com/docs/react/components/alert-dialog) and
  [Toast](https://heroui.com/docs/react/components/toast) pages.
- Headless UI: [home page](https://headlessui.com/), [Input](https://headlessui.com/react/input) (partly) and the props of
  [Dialog](https://headlessui.com/react/dialog).
- Others, one page each: [React Aria styling](https://react-aria.adobe.com/styling) (partly),
  [daisyUI with Vite](https://daisyui.com/docs/install/vite/),
  [Mantine styles](https://mantine.dev/styles/styles-overview/) and
  [MUI with Tailwind 4](https://mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4/) (the overview).
- PrimeReact: [Tailwind](https://www.primereact.org/docs/tailwind/guides/introduction.md),
  [Vite](https://www.primereact.org/docs/tailwind/guides/installation/vite.md),
  [Community License](https://primeui.dev/licenses/community), [Pricing](https://primeui.dev/pricing) (partly),
  [version 10 with Tailwind](https://v10.primereact.org/tailwind/) (partly) and the
  [version 10 repository](https://github.com/primefaces/primereact) (README).
- Storybook 11: [React with Vite](https://storybook.js.org/docs/get-started/frameworks/react-vite),
  [Viewport](https://storybook.js.org/docs/essentials/viewport),
  [Autodocs](https://storybook.js.org/docs/writing-docs/autodocs),
  [Accessibility tests](https://storybook.js.org/docs/writing-tests/accessibility-testing) and
  [Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon) (all partly, except the first).
- [Ladle](https://ladle.dev/docs/) and [React Cosmos](https://reactcosmos.org/docs) (introductions).
- [Tailwind CSS: Responsive design](https://tailwindcss.com/docs/responsive-design) (partly), and WCAG 2.2 target size:
  [minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) and
  [enhanced](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) (the criteria).
- [Tailwind CSS: Detecting classes in source files](https://tailwindcss.com/docs/detecting-classes-in-source-files)
  (partly).
- The npm registry, for versions, dates and peer dependencies.
- The throwaway copies, on Vite 8.4.3, React 19.3.1, TypeScript 6.0.3, ESLint 10.17.0 and Tailwind CSS 4.3.5.

Not verified:

- The throwaway test screens weren't opened in a browser. Only the demo's components were, and only in Edge. No screen reader was used.
- `npx shadcn add` with `--overwrite` was read about, not run. `--diff` was run on the demo's button.
- B's lint results, and the shared code between pages. The size figures are for one screen.
- PrimeReact's test was stopped once the license ruled it out, so there are no size figures for it.
- The layout components (`Stack`, `Grid`, `Box`) weren't built. Only the lint rules were tried.
- How well Base UI works in the future test environment. That belongs in the testing record.

Related: [ADR 00002](00002-application-architecture-and-directory-structure.md) has the folder structure, and
[ADR 00003](00003-architecture-linter.md) the import rules. Forms, data fetching and testing get their own records.
