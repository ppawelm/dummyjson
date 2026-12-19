# Login Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Design the login page in Figma from our own components, then make the code match it.

**Architecture:** Three stages, each ending with the user's approval: Figma (Tasks 1–5), shared components in code
(Tasks 6–8), the login page in code (Tasks 9–11). The login route owns the card, logo, heading and subtitle. `LoginForm`
owns the alert, fields, button and demo login.

**Tech Stack:** Figma Plugin API through `use_figma`, React 19, TypeScript, Tailwind CSS 4, Base UI, TanStack Query,
Vitest with Testing Library, Storybook 11.

**Spec:** `docs/superpowers/specs/2026-12-19-login-page-design.md`

## Global Constraints

- Copy all text from the spec's "Text" table exactly, including the `…` character in "Signing in…".
- Figma file key: `RzpYL4s3ZIFirMr1mCqTjc`. Never edit the "Sketches (draft)" page or the ADRs.
- In Figma, bind colors, spacing, corners and text styles to the existing variables and `Draft/…` styles. No raw values
  where a variable exists.
- Load `figma-use` before each `use_figma` call, plus `figma-generate-library` for components (Tasks 1–4) or
  `figma-generate-design` for screens (Task 5).
- Before changing UI code, follow the Storybook server's steps: `npx storybook skills component-docs --mcp`, then
  `npx storybook skills write-stories --mcp`.
- npm only, and no new dependencies. Temporary files stay on E:.
- Commit on `main`. Don't push. The pre-commit hook runs lint, the format check and all tests.
- Ports 5173 and 6006 already have servers running. Reuse them and don't stop them.
- Only visible text changes from "log in/out" to "sign in/out". Code names and `/login` stay.

## Review Focus

1. Signing in again after a failure on an expired session: the old warning must not come back (Task 9).
2. Pressing Show after typing: the password is kept and the form isn't submitted (Task 9).
3. The same wrong password twice: the second error takes focus again, like the first (Task 9).
4. A server error such as 500: people must not be told their password is wrong (Task 9).
5. A 320 px wide phone: nothing overflows, and the Show button doesn't cover the text (Task 11).

---

## Stage 1: Figma

### Task 1: Spacing, Logo, Card and Button

**Figma:** Foundations `64:2`, Basics `70:2`

**Interfaces:**

- Produces: variables `space/2xl` and `space/3xl`; component `Logo`; `Card` with `Padding=md | 2xl`; `Button` with
  `State=Pending` for `Size=Phone`. Record their node IDs for Tasks 3–5.

- [ ] **Step 1:** Save a named version of the file, "Before the login page", with `save_file_version`.
- [ ] **Step 2:** Add `space/2xl` = 48 ("Tailwind 12") and `space/3xl` = 64 ("Tailwind 16") to the "Foundations (draft)"
      collection, scope `GAP`, like the other steps.
- [ ] **Step 3:** In the Spacing table (`64:135`), clone row `64:182` twice. `2xl`: 48 px, `gap-12`, "Inside the login
      card". `3xl`: 64 px, `gap-16`, "Not used yet". Set each gap sample to the new value. Change "Five steps" in `64:134` to
      "Seven steps".
- [ ] **Step 4:** On Basics, add "Block / Logo", modeled on "Block / Card" (`109:59`). Make the `Logo` component from a
      copy of the header's logo frame (`74:379`): 182 × 32.
- [ ] **Step 5:** Turn `Card` (`109:48`) into a component set with `Padding=md` and `Padding=2xl`. Keep the original node as
      `md`, so existing instances stay linked. Bind the `2xl` padding to `space/2xl`. Update its description and the block's text.
- [ ] **Step 6:** Add `State=Pending, Size=Phone` to `Button` (`70:275`) for all 5 variants, copying the desktop pending
      look at 44 px high.
- [ ] **Step 7:** Screenshot both pages and the product card on "Components · Product parts". Expected: the new parts
      line up with their neighbors, nothing overlaps, and the product card looks as before.

### Task 2: Focus states for Input and Alert

**Figma:** Forms `76:447`, Feedback `76:449`

**Interfaces:**

- Produces: `Input` with `State=Invalid focus` for `Size=Desktop | Phone`; `Alert` with `State=Default | Focus`, where
  `Focus` exists only for `Kind=Error`.

- [ ] **Step 1:** Add `State=Invalid focus` to `Input` (`71:78`): the red border of `Invalid` with the outline of `Focus`.
      Add its column heading.
- [ ] **Step 2:** Add a `State` property to `Alert` (`74:219`). Name the existing variants `Default`, then add
      `Kind=Error, State=Focus` with the same outline as `Input`'s focus.
- [ ] **Step 3:** Screenshot both blocks. Expected: each focus outline is 2 px with a 2 px gap, as in the code
      (`outline-2 outline-offset-2 outline-ring`).

### Task 3: App header and outdated text

**Figma:** Page parts `76:451`, plus the intro text of every component page

**Interfaces:**

- Consumes: `Logo` (Task 1).
- Produces: `App header` built with `Logo`, with a "Sign out" button.

- [ ] **Step 1:** In all 4 variants of `App header` (`74:397`), replace the logo frame with a `Logo` instance at the same
      position.
- [ ] **Step 2:** Change the button label to "Sign out". In the notes `74:363` (Page parts) and `64:275` (Foundations),
      change "log out" to "sign out".
- [ ] **Step 3:** Remove the sentence "The component library is still undecided." from the intro of every component page.
      Search each page's text for "undecided" instead of relying on known IDs.
- [ ] **Step 4:** Screenshot `App header` and compare it with a screenshot from before the change. Expected: only the
      button label differs.

### Task 4: Login form component

**Figma:** new page "Components · Auth parts (draft)", after "Components · Product parts (draft)"

**Interfaces:**

- Consumes: `Button`, `Input` and `Alert` states (Tasks 1–2).
- Produces: component set `Login form` with `Size=Desktop | Phone` and
  `State=Default | Pending | Field errors | Wrong login | Server unreachable | Session expired`.

- [ ] **Step 1:** Create the page with the same frame, heading and block structure as Product parts (`76:454`). Intro:
      "Know about signing in, so in the code they belong in features/auth."
- [ ] **Step 2:** Build `State=Default` at 320 px (Desktop) and 358 px (Phone). It's a vertical stack with a `space/md`
      gap: Username `Field`, Password `Field` with the "Show" action, full-width primary `Button`, info `Alert`. Turn `Required`
      off and leave the placeholder empty.
- [ ] **Step 3:** Derive the other 5 states:

    | State              | Differences from Default                                                                          |
    | ------------------ | ------------------------------------------------------------------------------------------------- |
    | Pending            | Fields filled (`emilys`, ten dots), `Button` pending with "Signing in…"                           |
    | Field errors       | Both fields invalid with their messages, Username in `Invalid focus`                              |
    | Wrong login        | Fields filled, error `Alert` in `Focus` on top: "Invalid username or password. Please try again." |
    | Server unreachable | Fields filled, error `Alert` in `Focus` on top: "Could not reach the server."                     |
    | Session expired    | Warning `Alert` on top with the text from the spec                                                |

- [ ] **Step 4:** Check by script that every child except layout frames is an instance, and that no text is cut off. Then
      screenshot the set.

### Task 5: Login page

**Figma:** new page "Login (draft)", after "Sketches (draft)"

**Interfaces:**

- Consumes: `Logo`, `Card` (Task 1), `Login form` (Task 4).

- [ ] **Step 1:** Create the page with the section structure of the component pages: Introduction, Sketch, Changed since
      the sketch, Main decisions, Screens. Write them for someone who hasn't seen the repo.
- [ ] **Step 2:** Clone `4:2` into the Sketch section. Don't edit the clone.
- [ ] **Step 3:** Fill in "Changed since the sketch" and "Main decisions" from the spec's lists, one line each with its
      reason.
- [ ] **Step 4:** Build 12 screens named `Login / <State> / Desktop` (1280 × 800) and `Login / <State> / Phone`
      (390 × 844), one row per state. Desktop: a centered `Card` (`Padding=2xl`, 416 px wide) holding `Logo`, the heading in
      `Draft/Page title/Desktop`, the muted subtitle and `Login form`. Phone: the same stack without a card, 16 px from the
      edges, with `Draft/Page title/Phone`. Gaps: `space/lg` between logo, heading group and form, `space/xs` between heading and
      subtitle. Fill the card's slot the way `Product card` does.
- [ ] **Step 5:** Next to each row, add the state's name and its focus and screen reader behavior from the spec.
- [ ] **Step 6:** Screenshot each row and the whole page. Check the text against the spec, and look for overlaps, cut-off
      text and detached instances. Confirm that `4:2` on the Sketches page is unchanged.

**Stop:** send the user the link to the page and wait for their approval. If they change something, update the spec too.

---

## Stage 2: Shared components in code

### Task 6: Logo

**Files:**

- Create: `src/components/ui/logo/logo.tsx`, `logo.stories.tsx`, `logo.test.tsx` in the same folder
- Modify: `src/components/layouts/app-header/app-header.tsx`
- Test: `src/components/layouts/app-header/app-header.test.tsx` (new)

**Interfaces:**

- Produces: `function Logo({ className, ...props }: ComponentProps<'span'>)`. It isn't a link. The PC mark is
  `aria-hidden`.

- [ ] **Step 1: Write the failing tests**

```tsx
// logo.test.tsx
test('reads as the app name, without the mark', () => {
    render(
        <a href="/">
            <Logo />
        </a>,
    );
    expect(
        screen.getByRole('link', { name: 'Product Catalog' }),
    ).toBeInTheDocument();
});

// app-header.test.tsx
test('the logo leads home', () => {
    render(<AppHeader homeTo="/" />);
    expect(
        screen.getByRole('link', { name: 'Product Catalog' }),
    ).toHaveAttribute('href', '/');
});

test('a signed-in user can sign out', async () => {
    const onLogOut = vi.fn();
    render(<AppHeader homeTo="/" userName="emilys" onLogOut={onLogOut} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onLogOut).toHaveBeenCalledOnce();
});
```

- [ ] **Step 2:** Run `npx vitest run src/components/ui/logo src/components/layouts/app-header`. Expected: FAIL, because
      `Logo` doesn't exist and the button says "Log out".
- [ ] **Step 3:** Move the mark and name from `AppHeader` into `Logo`, with their classes. `AppHeader` keeps the `Link`
      around it, and its button says "Sign out".
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Add a `Default` story for `Logo`. Screenshot it and both `AppHeader` stories at 320 and 1280 px, and
      compare them with Figma.
- [ ] **Step 6:** Commit: `feat: add Logo and use it in AppHeader`

### Task 7: Card padding

**Files:**

- Modify: `src/components/ui/card/card.tsx`, `card.stories.tsx`
- Test: `src/components/ui/card/card.test.tsx`

**Interfaces:**

- Produces: `Card` with `padding?: 'md' | '2xl'`, default `'md'` (`p-4`). `2xl` is `p-12`.

- [ ] **Step 1: Write the failing test**

```tsx
test('padding 2xl replaces the default padding', () => {
    render(<Card padding="2xl">Apple</Card>);
    const card = screen.getByText('Apple');
    expect(card).toHaveClass('p-12');
    expect(card).not.toHaveClass('p-4');
});
```

- [ ] **Step 2:** Run `npx vitest run src/components/ui/card`. Expected: FAIL on the new test only.
- [ ] **Step 3:** Add the prop with `cva`, as `Alert` does, and a doc comment naming both sizes.
- [ ] **Step 4:** Run the same command. Expected: PASS, including the existing `p-4` tests.
- [ ] **Step 5:** Add a `LargePadding` story and compare it with Figma's `Padding=2xl`.
- [ ] **Step 6:** Commit: `feat: add a padding option to Card`

### Task 8: "Sign out" wording and docs

**Files:**

- Modify: `src/app/app-layout.tsx`, `README.md`, `CLAUDE.md`
- Test: `src/app/app-layout.test.tsx`

- [ ] **Step 1:** In the test, rename it to "Sign out clears the session and goes to /login" and look for the button
      "Sign out". Run `npx vitest run src/app/app-layout.test.tsx`. Expected: FAIL.
- [ ] **Step 2:** Change the button's text in `app-layout.tsx`. Run it again. Expected: PASS.
- [ ] **Step 3:** In `README.md`, change "log in/out", "logged in/out", "logins" and "Log-out" to the "sign" wording. Leave
      code names and `/login` alone.
- [ ] **Step 4:** In `CLAUDE.md`, replace "No application code exists yet" with the npm scripts from `package.json` and a
      short architecture overview that points to ADR 00002. Add the two new Figma pages with their node links, and add `Logo` to
      the Basics line.
- [ ] **Step 5:** Run `npm run lint`, `npm run format:check`, `npx tsc -b` and `npm test`. Expected: all pass.
- [ ] **Step 6:** Commit: `feat: say "Sign out" and update the docs`

**Stop:** show the user the stories next to their Figma nodes and wait for their approval.

---

## Stage 3: The login page in code

### Task 9: Rebuild LoginForm

**Files:**

- Move with `git mv`: `login-form.tsx`, `login-form.test.tsx` and `login-form-schema.ts` from
  `src/features/auth/components/` to `src/features/auth/components/login-form/`, as the product components are laid out
- Create: `src/features/auth/components/login-form/login-error-message.ts`
- Modify: the import in `src/app/routes/login.tsx`

**Interfaces:**

- Consumes: `Field`, `Input`, `Button`, `Alert`; `useLogin()`, which stays as it is.
- Produces: `LoginForm({ onLoggedIn, sessionExpired }: { onLoggedIn: () => void; sessionExpired?: boolean })` and
  `loginErrorMessage(error: Pick<ApiError, 'status' | 'message'>): string`.

- [ ] **Step 1:** Move the files, fix the import and run `npx vitest run src/features/auth`. Expected: PASS.
- [ ] **Step 2: Update and add tests in `login-form.test.tsx`**

Let `renderForm(props = {})` pass props on to `LoginForm`, and find the submit button by `/^Sign(ing)? in/`. Change the
expected API error text in "a wrong password shows the API message" to the constant below and rename the test to "a wrong
password shows our message". The other existing tests stay.

```tsx
const WRONG_LOGIN = 'Invalid username or password. Please try again.';

/** Submits a login that the server rejects, and returns the alert. */
async function failToSignIn() {
    fetchMock.mockResolvedValueOnce(
        json({ message: 'Invalid credentials' }, 400),
    );
    fillIn('emilys', 'wrong');
    submit();
    return screen.findByRole('alert');
}

test('the error alert takes focus, also the second time', async () => {
    renderForm();
    const first = await failToSignIn();
    await waitFor(() => expect(document.activeElement).toBe(first));
    submitButton().focus();
    await failToSignIn();
    await waitFor(() =>
        expect(document.activeElement).toBe(screen.getByRole('alert')),
    );
});

test.each([
    [500, 'Server is down'],
    [429, 'Too many requests'],
])('a %i shows its own message', async (status, message) => {
    fetchMock.mockResolvedValue(json({ message }, status));
    renderForm();
    fillIn('emilys', 'emilyspass');
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe(message);
});

test('an unreachable server is not called a wrong password', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    renderForm();
    fillIn('emilys', 'emilyspass');
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe(
        'Could not reach the server.',
    );
});

test('a failed sign-in replaces the session warning for good', async () => {
    renderForm({ sessionExpired: true });
    expect(screen.getByRole('status').textContent).toBe(
        'Your session expired. Sign in again. Changes made in this session were lost.',
    );
    await failToSignIn();
    expect(screen.queryByRole('status')).toBeNull();
    fetchMock.mockReturnValue(new Promise(() => {}));
    submit();
    await screen.findByText('Signing in…');
    expect(screen.queryByRole('status')).toBeNull();
});

test('Show reveals the password without submitting', () => {
    renderForm();
    fillIn('emilys', 'secret');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveProperty('type', 'text');
    expect(screen.getByLabelText('Password')).toHaveProperty('value', 'secret');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password')).toHaveProperty(
        'type',
        'password',
    );
    expect(fetchMock).not.toHaveBeenCalled();
});
```

- [ ] **Step 3:** Run `npx vitest run src/features/auth`. Expected: FAIL on the new and changed tests.
- [ ] **Step 4:** Write `loginErrorMessage`: the `WRONG_LOGIN` text for status 400 and 401, otherwise `error.message`.
- [ ] **Step 5:** Rebuild the form's markup from our components and delete the local `TextField`. Keep the submit logic.
      Decisions:
    - The alert comes first inside the form. The error `Alert` has `tabIndex={-1}`, and an effect on `error` focuses it.
    - The session warning is `<Alert kind="warning" role="status">`. State records that a sign-in has failed and keeps the
      warning hidden from then on.
    - The fields get the native `required` attribute on `Input`, not on `Field`, which would add a star.
    - Show is `<Button variant="link" size="compact">` in `Input`'s `action`, with the visible text "Show" or "Hide" and the
      `aria-label` from the spec.
    - The submit button uses `pending={isPending}`, which replaces the hand-written `aria-disabled`.
- [ ] **Step 6:** Run the same command, then `npm run lint`. Expected: PASS.
- [ ] **Step 7:** Commit: `feat: build LoginForm from the UI components`

### Task 10: Login route

**Files:**

- Modify: `src/app/routes/login.tsx`
- Test: `src/app/routes/login.test.tsx`

**Interfaces:**

- Consumes: `LoginForm` (Task 9), `Card` `padding` (Task 7), `Logo` (Task 6), `Text`.

- [ ] **Step 1: Update the tests.** In `logInFrom`, look for the button "Sign in". Replace the body of "an expired session
      is explained on the login page" with the code below, and add the second test.

```tsx
test('an expired session is explained on the login page', async () => {
    renderApp('/login?from=%2F&reason=expired');
    const notice = await screen.findByText(expiredNotice);
    expect(notice.closest('[role="status"]')).not.toBeNull();
    expect(notice.textContent).toBe(
        'Your session expired. Sign in again. Changes made in this session were lost.',
    );
});

test('the page names the app and what to do', async () => {
    renderApp('/login');
    expect(
        await screen.findByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeTruthy();
    expect(screen.getByText('Product Catalog')).toBeTruthy();
    expect(
        screen.getByText('Use the demo account to look around.'),
    ).toBeTruthy();
});
```

- [ ] **Step 2:** Run `npx vitest run src/app/routes/login.test.tsx`. Expected: FAIL on the heading test. The session test
      also fails until the route passes `sessionExpired`.
- [ ] **Step 3:** Rebuild the page: `main` fills the screen height and centers one `Card padding="2xl"`, 416 px wide, from
      `md` up. Below `md`, the card loses its border, corners and padding (`max-md:` classes) and starts at the top, 16 px from
      the edges. Inside: `Logo`, an `h1` `Text` (`page-title`), the muted subtitle, and
      `<LoginForm onLoggedIn={goBack} sessionExpired={isSessionExpired(searchParams)} />`. Gaps as in Task 5.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: rebuild the login page to match Figma`

### Task 11: Stories and comparison with Figma

**Files:**

- Create: `src/features/auth/components/login-form/login-form.stories.tsx`

- [ ] **Step 1:** Write the stories `Default`, `Pending`, `FieldErrors`, `WrongLogin`, `ServerUnreachable` and
      `SessionExpired`. A decorator adds a `QueryClientProvider` with a fresh `createQueryClient()` per story. Each state that
      needs a response replaces `globalThis.fetch` in the story's `beforeEach` and restores it in the returned cleanup, then its
      `play` function fills in the form and submits. No story may reach the real API.
- [ ] **Step 2:** Screenshot the 6 stories at 320, 390 and 1280 px wide. Compare them with the `Login form` variants. Fix
      whichever side is wrong and compare again.
- [ ] **Step 3:** Check accessibility on each story. Expected: no violations.
- [ ] **Step 4:** In the running app, compare `/login` with the 12 Figma screens, using Playwright to hold, reject or abort
      `**/auth/login`. `/login?reason=expired` shows the session warning.
- [ ] **Step 5:** In the running app, check by keyboard: the tab order is username, password, Show, Sign in; Enter submits;
      focus moves to the error alert. At 320 px, nothing overflows and a long password doesn't run under Show. Sign in once for
      real, sign out, and confirm that a refresh keeps you signed in.
- [ ] **Step 6:** Run `npm run lint`, `npm run format:check`, `npm test` and `npm run build`. Expected: all pass.
- [ ] **Step 7:** Commit: `feat: add LoginForm stories`

**Stop:** show the user the finished page next to Figma, and mention the `/ui-review` skill.
