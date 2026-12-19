# Pitfalls

Each of these happened while building the login page. Put the ones that apply into the agents' prompts, because a new agent
hasn't seen this file.

## Planning

| What happened                                                                          | Do this                                                      |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| The form was written by hand, then rewritten when a form library was chosen            | Settle libraries with `/adr` before the plan                 |
| The design had no rule between phone and desktop, so the form is 735 px wide at 767 px | Ask about the widths in between                              |
| The design didn't say what shows after a successful sign-in, so the form looked idle   | Design the moment between success and the next page          |
| One task renamed a button that the next task's test still looked for                   | Check that each commit passes the whole test suite by itself |
| A brief said "gaps as in Task 5", which its agent couldn't see                         | Put the values in the prompt                                 |
| The stories came last, so one state was seen for the first time after two reviews      | Write stories together with the component                    |

## Figma

- Git can't see Figma. Save a named version first, take "before" screenshots, and list the ID of every changed node, so a
  reviewer can check them.
- New variants can lose their links to the component's Label and Icon properties. Compare the links with an existing variant.
- A slot that clips its content cuts off focus rings. Turn clipping off in the component, not in each instance.
- A wider component set can be cut off by the frame around it. Check the whole page, not only the new block.
- Search all pages for text that the change makes wrong, such as "not used yet". Don't rely on known node IDs.
- The sketches and the architecture page are never edited. Copy a sketch, and compare the original before and after.
- Figma uses Inter and the app uses the system font. Text is narrower in the browser and wraps differently. Name it once
  and don't "fix" it with spacing.

## Browser

- **The password `emilyspass` blocks the page.** After a form is sent with it, Playwright's Chrome stops passing clicks and
  keys to the page, which looks like broken buttons. Use a random password with faked responses, or set `catalog.accessToken`
  in `sessionStorage`.
- Fake the API for every check. Use the real one only when the user agreed to it, for a fixed number of calls.
- The servers on 5173 and 6006 may belong to the user. Reuse them, and never stop them.
- A rejected request always logs "Failed to load resource" in the console. That line isn't a bug.
- `:focus-visible` shows no ring after a mouse click. Check rings with the keyboard.
- Save screenshots in the plan's `shots/` folder under `.superpowers/sdd/`.

## Storybook

- Fake `fetch` in every story, also in the ones that send nothing by themselves, because anyone can press the button.
- The docs page shows all stories at once and doesn't run their play functions. Restore the real `fetch` only when the last
  story is gone.
- A play function checks the exact text, not only that an alert exists. Otherwise two stories can swap messages unnoticed.
- Stories can't import `@/testing`, and feature stories can't import TanStack Query. The query client comes from
  `.storybook/preview.tsx`.

## Code

- `max-md:p-0` next to `p-12` wins through CSS order, not through `cn`. A class name test doesn't prove it, so measure it in
  the browser.
- An error alert takes focus on every failure, also when the message is the same as before.
- A second submit can come in the same tick, while validation runs, or after a success. Test all three.
- Show the app's own text only for the errors it fits. A server error must not read as a wrong password.
- React Hook Form: `onSubmit={handleSubmit(fn)}` fails the lint rule `react-hooks/refs` when `fn` reads a ref. Call
  `handleSubmit` inside an event handler. The other traps are in ADR 00015.

## Agents and reviews

- A reviewer approved a page without opening the screenshots. Ask for the list of images it opened, and look at a few
  yourself.
- "It's probably the browser" isn't a result. Reproduce the problem, change one thing at a time, and include a plain page
  without our code.
- An agent's guess about an error was wrong. Check the cause before you repeat it to the user.
- A test can pass for the wrong reason. Break the code for a moment and see the test fail.
- The commit hook doesn't run `tsc` or the build. Run both before each commit.
