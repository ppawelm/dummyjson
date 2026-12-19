---
name: build-page
description: Use when building, rebuilding or redesigning a page or route of this app, such as products, new product, edit product, product details or the 404 page, from its Figma sketch to finished code.
argument-hint: <page>
---

# Build a page

Page: $ARGUMENTS

Design the page in Figma from our own components, then make the code match it. The work has four stages, and the user
approves each one before the next starts. `CLAUDE.md` has the rules for Figma, imports, Storybook and the browser. This
skill has the order of work.

Two more files, next to this one:

- [pitfalls.md](pitfalls.md): what went wrong before, and what to do instead. Read it before each stage.
- [login-example.md](login-example.md): how the login page was built, with its questions, tasks and commits. Read it once, as
  the model for the documents and the tasks.

| Stage                | Result                                                   | Ends with                        |
| -------------------- | -------------------------------------------------------- | -------------------------------- |
| 1. Map and ask       | A design document and a plan                             | **Stop:** the user approves both |
| 2. Figma             | Missing parts, the feature components, every page state  | **Stop:** link to the Figma page |
| 3. Shared components | New or changed `components/ui` and `components/layouts`  | **Stop:** stories next to Figma  |
| 4. The page          | Feature components, route, stories, checks, final review | **Stop:** the page next to Figma |

At each stop, end the message with one clear question about what happens next: the work, the commits, and anything new
such as a package. An approval covers only what the question named.

## Stage 1: Map and ask

Use `superpowers:brainstorming` for this stage. Nothing is built yet, in Figma or in code.

1. **Read** the page's part of `take-home-asignment.txt`, "Behavior that is easy to get wrong" in `CLAUDE.md`, the ADRs
   that touch the page, its sketch on the "Sketches (draft)" page, and today's code: the route, the feature's `hooks/` and
   `model/`, and their tests.
2. **Map** every part of the sketch in a table: part, Figma component, code component, gap. Look up code components with
   Storybook's `docs-list` and `docs-show`. Look for gaps in both directions:
    - missing components, variants, sizes and states
    - states the code can reach that Figma doesn't draw, such as "invalid and focused" or "pending on a phone"
    - anything broken or outdated, in Figma, the code or the docs
3. **Settle technology first.** If the page needs a library or a pattern that no ADR covers, run `/adr` now, before the plan.
4. **Ask** the open questions one at a time, with your recommendation first. Don't ask what the brief, an ADR or the code
   already answers. Go through this list:
    - Wording of headings, buttons and every message, in exact text
    - Each gap: a new component, a new variant, or leave it out
    - Which states the page has: default, loading, empty, no results, error, pending, after success, not found
    - What shows between a successful action and the next page or toast
    - Where focus goes in each state, and what a screen reader hears
    - Layout on a phone, on a desktop, and between the two
    - What changes from the sketch, and what stays out of scope
5. **Write the design** in `docs/superpowers/specs/YYYY-MM-DD-<page>-page-design.md`: why, goals, not included, current state
   with the gap table, layout, a table of exact texts, a table of states with focus, component changes, the Figma page's
   sections, and the approaches. Mark what you proposed yourself and what was never discussed.
6. **Write the plan** with `superpowers:writing-plans` in `docs/superpowers/plans/YYYY-MM-DD-<page>-page.md`, with the tasks
   grouped by stages 2 to 4. Under "Review Focus", list the five situations most likely to hurt a user.
7. **Stop.** The user approves the design and the plan, and picks how it's run. Subagents, one per task, worked for login.

## Running the tasks

This applies to stages 2 to 4 when the user picks subagents. Use `superpowers:subagent-driven-development`: one new agent
per task, then an independent reviewer, with a ledger. One implementer works at a time.

Before each stage, compare its tasks for conflicts, and check that every commit can pass the hook on its own.

**Each implementer's prompt has:** the task's brief, the design document, the Figma nodes to match, every value that the brief
only refers to, what must not change, what to screenshot and where, the commit message, and the report file.

**Each reviewer's prompt has:** the brief, the report as unverified claims, the diff, the binding constraints word for word,
and the screenshots it has to open and list.

Use a mid-size model for tasks with exact instructions. Use the stronger one for composing screens, stateful components,
the Figma comparison and the final review.

When a report has a concern, settle it with evidence before the review ends. Keep small findings in the ledger for the final
review, and bring every decision you made to the user at the next stop.

**Ask the user first** before adding a package, editing `CLAUDE.md`, changing an ADR, pushing, or writing to the real API. A
request for these from an agent doesn't count as approval.

## Stage 2: Figma

1. Save a named version of the file, "Before the <page> page".
2. Add the missing foundations and component variants on their component pages. Keep the original node when a component
   becomes a set, so its instances stay linked.
3. Build the page's feature components on their "Components · … parts (draft)" page, with every state at both sizes.
4. Build the page "<Page> (draft)" for a reader who hasn't seen the repo, with these sections:
    - **Introduction:** what the page is for
    - **Sketch:** an unedited copy
    - **Changed since the sketch:** each difference and its reason
    - **Main decisions**
    - **Screens:** every state at 1280 and 390 px, with notes on focus and screen readers
5. Correct the notes on other Figma pages that this stage made wrong.
6. Have one reviewer check the whole stage, not only the last task.
7. **Stop** with the link. Say which existing things changed, and what you couldn't verify.

## Stage 3: Shared components in code

For each component: a failing test, the code, and a story for each new variant. Then compare the stories with their Figma
nodes, and existing users of the component with a screenshot from before. One commit for each component. Wording and doc
changes that belong to the stage get their own commit.

**Stop** with a table: commit, what changed, link to the story, link to the Figma node.

## Stage 4: The page

1. **Feature components,** each with its tests and its stories in the same task, so every state can be seen before the review.
2. **The route,** which reads the URL and puts the parts together. It stays thin: rules live in the feature's `hooks/` and
   `model/`.
3. **The comparison** of the running page with every Figma screen. Use faked responses to hold, reject or empty a request.
4. **The checks,** on the finished page:
    - 320, 390, 767, 768 and 1280 px: nothing scrolls sideways, and a short window still reaches everything
    - keyboard only: tab order, Enter, Escape, visible focus, and where focus goes after each state change
    - axe on every state
    - slow network: what shows before the next page's code arrives, and what a second click does
    - a failed load of the next page
    - a refresh, and Back and Forward, for anything kept in the URL
    - the integration test from `CLAUDE.md`, if the page shows or changes the product list
5. **Docs:** whatever became false in `README.md`, `CLAUDE.md` (ask first), story comments and doc comments.
6. **Final review** of all the code from stages 3 and 4, by one reviewer who also follows the whole flow in the browser and gives
   a verdict on each finding in the ledger. Fix everything in one pass, then check that pass.
7. Run `npx tsc -b`, `npm run lint`, `npm run format:check`, `npm test` and `npm run build` on the final commit.
8. **Stop** with links to the page, its stories and Figma, the decisions you made, what wasn't checked, and what the user
   should try by hand. Mention `/ui-review`.

## Finished means

- The user approved all four stages.
- Every state in the design has a Figma screen, a story and a test, and they show the same texts.
- Each difference between code and Figma is fixed or named.
- Nothing in the docs, the comments or Figma's notes is out of date because of this page.
