---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-16 # when the record was last updated
decision-makers: pawel
---

# 00006. Use Zod to validate API responses and forms

## Context and Problem Statement

ADR 00005 writes the API types by hand. They're our claim about what DummyJSON returns, and nothing checks that claim
while the app runs. The app also has a login form and a product form, and the brief asks for product forms to be
validated.

Should one library check both, and which one?

## Requirements

From the brief:

- "Validate product forms." The product form has a title, price, description, images and category.
- "Show clear validation messages associated with the relevant fields."

From the decision-maker (2026-12-16):

- Consider validating data in the API client, for example with Zod.
- Consider the same library for form validation.
- This is a management platform, so bundle size isn't a main concern.

From earlier records:

- `lib/` may import npm packages, but a feature's `model/` folder may not (ADR 00003).
- A response that can't be used is an `ApiError` (ADR 00005).
- It works with TypeScript 6.0.3 (ADR 00001).

Inferred, not stated:

- _(inferred)_ Each shape is written once, and its TypeScript type comes from it.
- _(inferred)_ Form inputs give text, so a price has to be turned into a number. An empty price must not become `0`, which
  is what `Number('')` returns.

## Open Questions

1. **What happens when one product in the list is invalid?**
   _Answer (2026-12-16): the whole request fails and the page shows its error state. Skipping the product would hide the
   problem and make the page count wrong._
2. **Is a form library needed, such as React Hook Form?** That gets its own record. Options B, C and D all work with React
   Hook Form, so this choice doesn't limit that one.

## Considered Options

- **A. No library.** Small check functions of our own.
- **B. Zod** 4.6.7
- **C. Zod Mini**, imported from `zod/mini`. It's the same package as B, with functions instead of chained methods.
- **D. Valibot** 1.6.0

**ArkType** 3.0.10 was ruled out: its check of the product list alone added 125.5 kB.

Each option was built in a throwaway project on 2026-12-16 with the same checks: the product list, partial create and
update responses, the login form and the product form. All four:

- accepted all 194 live products, and rejected the list when one price was removed
- turned the price `"12.5"` into `12.5`, and rejected an empty price, spaces, `abc`, `0`, `-1` and `1e999`
- gave our own messages for each field
- passed TypeScript 6.0.3 in strict mode

|                                       | A. No library    | B. Zod                                | C. Zod Mini     | D. Valibot                         |
| ------------------------------------- | ---------------- | ------------------------------------- | --------------- | ---------------------------------- |
| Added to the bundle (gzip)            | **0.7 kB**       | 24.0 kB                               | 7.3 kB          | 2.4 kB                             |
| New runtime dependencies              | **0**            | 1                                     | 1               | 1                                  |
| Type comes from the schema            | Our own helpers  | Yes                                   | Yes             | Yes                                |
| Default message for the missing price | Our own          | "expected number, received undefined" | "Invalid input" | "Expected "price" but received..." |
| Says which field failed               | Our own          | Yes                                   | Yes             | Yes                                |
| Works with React Hook Form            | Needs an adapter | Yes                                   | Yes             | Yes                                |
| npm downloads, 9 to 15 December 2026  |                  | 505 million                           | same package    | 41 million                         |

Sizes were measured with this project's Vite 8.4.3. For comparison, the app's main bundle is 100.65 kB today. Checking all
194 products took 0.5 ms or less with each library.

## Recommendation

**Option B: Zod, for both API responses and forms.**

The first draft recommended Zod Mini, because it assumed that bundle size matters. The decision-maker pointed out that
this is a management platform. People log in and use it repeatedly, so the extra 17 kB is mostly a one-time download that
the browser then caches.

Why a library:

- A wrong response fails in one place, with the name of the field, instead of crashing later in a component.
- The schema replaces the handwritten type, so it's not a second thing to keep up to date.
- The forms need validation anyway, so one tool covers both.

Why Zod:

- Its schemas are the shortest to write and the easiest to read: `z.string().trim().min(1, 'Enter a title')`, against
  `z.string().check(z.trim(), z.minLength(1, 'Enter a title'))` in Zod Mini.
- Its default messages say what was expected and what arrived, which helps when an API response is wrong.
- It's by far the most used of these, and most examples use its syntax.
- Its own docs recommend it over Mini unless size is a strict limit.

Why not the others:

- **A (no library)** is the smallest and works. But it means maintaining our own small validation library, and the form
  rules and API checks share nothing. **Choose A if avoiding dependencies matters most.**
- **C (Zod Mini)** does the same for 17 kB less, with longer schemas and weaker default messages. **Choose C if size
  becomes a strict limit.** It's in the same package, but the schemas would have to be rewritten.
- **D (Valibot)** is the smallest library, but less widely known, and its style is close to Zod Mini's.

This doesn't change the choice against axios in ADR 00005. axios would replace only a few lines of `request`, while Zod does
work we'd otherwise have to write and maintain.

### Proposed setup

```text
src/lib/api-client/
  request.ts              checks every successful response against a schema
  auth.ts, products.ts    the response schemas, and the types made from them
src/features/auth/components/login-form-schema.ts
src/features/products/components/product-form-schema.ts
```

> **Note (2026-12-16):** response schemas now live in a `schemas.ts` in each entity's folder, such as
> `lib/api-client/products/schemas.ts`.

- `request(path, schema, options)` returns checked data. If the data doesn't match, it throws an `ApiError` with the
  Zod error as its `cause`. The user sees a general message, not the technical one.
- **Response schemas list only the fields the app uses.** Other fields are dropped, so a change to them can't break the
  app.
- Create and update responses have their own schema, where only `id` is required.
- **Forms have their own schemas**, separate from the API's. They start from text inputs and need rules the API doesn't
  have, such as a price above 0.
- Form schemas live next to the form, because `model/` can't import npm packages. ADR 00003 doesn't have to change.
- Every form rule has its own message, because Zod's defaults are written for developers, not users.

## Decision Outcome

Chosen option: "B. Zod", for both API responses and forms, with the proposed setup above, because this is a management
platform, so its larger bundle matters less than it would on a public site.

### Consequences

- Good, because types and data can't silently disagree in the fields the app uses.
- Good, because API and form checks are written the same way, in a syntax many developers know.
- Bad, because it adds a runtime dependency and 24 kB. `request` needs it, so it loads on the first page.
- Bad, because one invalid product makes the whole list fail.
- Neutral, because test data has to match the schemas.

### Confirmation

- Tests for `request` cover a response with a missing field and one with a wrong type. Both give an `ApiError`.
- A test covers partial create and update responses.
- Form tests cover each rule, including an empty price, and check that the message belongs to its field.
- The build output shows the size that was really added.

## Pros and Cons of the Options

### A. No library

- Good, because it's the smallest, with no dependency.
- Bad, because the helpers for objects, lists and optional fields are ours to write, test and explain.
- Bad, because a form library would need an adapter for it.

### B. Zod

- Good, because chained methods are short and easy to discover in an editor.
- Good, because its default messages say what was expected and what arrived.
- Bad, because it's the largest of the four, at 24 kB.

### C. Zod Mini

- Good, because only the functions that are used end up in the bundle.
- Good, because it's part of the `zod` package, with the same maintainers and docs.
- Bad, because its author calls it "more verbose and less discoverable" than Zod.
- Bad, because its default message is only "Invalid input". The English messages can be loaded separately.

### D. Valibot

- Good, because it's the smallest library here.
- Neutral, because its style is close to Zod Mini's.
- Bad, because `v.number()` accepts `Infinity`, so a price of `1e999` passed until `v.finite()` was added. Zod rejects it by
  default.
- Bad, because an error in a list is reported under a key such as `images.0`, not `images`, so the form has to handle that.

## More Information

Sources read on 2026-12-16, partly by searching the pages for the relevant sections:

- Zod: [Zod Mini](https://zod.dev/packages/mini) and [Formatting errors](https://zod.dev/error-formatting).
- Valibot: [Comparison](https://valibot.dev/guides/comparison/) and [Issues](https://valibot.dev/guides/issues/).
- [Standard Schema](https://standardschema.dev/), the shared interface that lets other tools accept Zod and Valibot schemas.
- [React Hook Form resolvers](https://github.com/react-hook-form/resolvers). Version 7.0.21 was tried with B, C and D through
  its Standard Schema resolver.
- MDN: [Constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation). The
  browser's own checks (`required`, `min`) can't check API responses, so they aren't a separate option here.
- The npm registry, for versions, peer dependencies and download counts.

Not verified:

- The options ran in Node.js, not in a browser or inside a React form.
- Downloads include other projects' dependencies, so they show how common a library is, not how many people chose it.

Related: [ADR 00003](00003-architecture-linter.md) and [ADR 00005](00005-api-client.md). The form library gets its own
record.
