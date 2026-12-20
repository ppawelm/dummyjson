---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-19 # when the record was last updated
decision-makers: pawel
---

# 00015. Use React Hook Form with Zod for forms

## Context and Problem Statement

`LoginForm` handles its form by hand: it reads the inputs, runs the Zod schema, keeps the field errors and focuses the
first invalid field. The product form for creating and editing comes next and is harder, with a price, a category and a
list of images. ADR 00006 chose Zod and left the form library to its own record.

Which library should handle the app's forms?

## Requirements

From the decision-maker (2026-12-19):

- Use a form library, such as React Hook Form or Formik, instead of handwritten form code.

From the brief:

- "Validate product forms."
- "Show clear validation messages associated with the relevant fields."

From earlier records and the design:

- Zod schemas hold the form rules (ADR 00006).
- Works with React 19 (ADR 00001) and with our own `Field`, `Input`, `Select` and `Textarea` (ADR 00009).
- The login form keeps its approved behavior: focus on the first invalid field, one request for a double submit, and an
  error alert that takes focus.

Inferred, not stated:

- _(inferred)_ A price is typed as text and saved as a number.
- _(inferred)_ The product filters aren't part of this. They live in the URL and have no submit button.

## Open Questions

1. **When does a field's error message go away?** Today it stays until the next submit. React Hook Form's default is to check
   a field again on every change once the form has been submitted, so the message goes away as soon as the value is right.
   The design doesn't say. The recommendation uses the default.
   _Answer (2026-12-19): the message goes away as soon as the value is valid, so the default stays._

## Considered Options

- **A. No library.** Keep the handwritten code.
- **B. React Hook Form** 7.94.0 with `@hookform/resolvers` 7.0.22
- **C. Formik** 2.4.9
- **D. TanStack Form** 1.33.6
- **E. Base UI's `Form`**, part of `@base-ui/react`, which the app already uses

The login form was built with B, C and D in a throwaway copy of the project on 2026-12-19, and the 20 existing tests were run
against each. E wasn't built, because it takes field errors through Base UI's own `Field.Root`, and our `Field` doesn't use
that.

|                                         | A. No library | B. React Hook Form | C. Formik       | D. TanStack Form |
| --------------------------------------- | ------------- | ------------------ | --------------- | ---------------- |
| Lines in the login form                 | 143\*         | **106**            | 140             | 151              |
| Login tests passed, unchanged           | 20            | 17                 | 17              | 17               |
| Login tests passed, once 3 of them wait | 20            | 20                 | 20              | 20               |
| All JavaScript (gzip)                   | **153.9 kB**  | 167.6 kB           | 165.4 kB        | 168.7 kB         |
| Uses a Zod schema                       | By hand       | Through a resolver | By hand         | Directly         |
| Gives the submit handler Zod's output   | Yes           | Yes                | No, parse again | No, parse again  |
| Focuses the first invalid field         | By hand       | **Built in**       | By hand         | By hand          |
| Latest release                          |               | 2026-12-18         | 2025-11-10      | 2026-11-26       |
| npm downloads, 12 to 18 December 2026   |               | 71.5 million       | 7.0 million     | 7.4 million      |

\* The handwritten form has comments that the trial versions mostly lack, so the real difference is a little smaller.

The same 3 tests fail at first with every library. They expect messages at once, and the libraries validate
asynchronously.

## Recommendation

**Option B: React Hook Form with the Zod resolver.**

- It needed the least code, and it's the only one that focuses the first invalid field by itself.
- The submit handler gets what the schema returns, so the username is already trimmed and the price is already a number.
  Formik and TanStack Form pass the raw text, so the schema has to run twice.
- It has a list helper for the product's images.
- It's actively released and by far the most used of the three.

**It helps the product form more than the login form.** The login form loses its reading, error and focus code. It keeps the
code about the request, which no library replaces: blocking a double submit, the focused error alert, and the session
warning.

Why not the others:

- **A (no library)** is the smallest, by 14 kB, and works today. But the product form would need the same code again, plus a
  list of images. **Choose A if the login form were the only form.**
- **C (Formik)** saved almost nothing here. It has no built-in Zod support or focus handling, and its last release is more
  than a year old.
- **D (TanStack Form)** takes a Zod schema directly and has strong types, but it needed the most code here. **Choose D if
  you want one family of libraries with TanStack Query.**
- **E (Base UI's `Form`)** adds no dependency, but Zod's errors are mapped by hand, and `Field` would have to be rebuilt.

### Proposed setup

- The libraries are imported only in a feature's `components/`. The import rules already allow that, so ADR 00003 doesn't
  change.
- Schemas stay next to their form, as in ADR 00006.
- `Input`, `Select` and `Textarea` use `register`. Controls without a plain input, such as `ImageUrlRow`, use `Controller`.
- A rejected request stays in TanStack Query's `error`. It isn't copied into the form's errors.

What the trial showed has to be handled:

- **Double submits:** React Hook Form doesn't block them, so the login form keeps its guard.
- **Lint:** `onSubmit={handleSubmit(signIn)}` fails `react-hooks/refs` when the handler reads a ref. Calling `handleSubmit`
  inside an event handler passes.
- **Images:** a list must hold objects, not plain text, so the form uses `{ url }` and converts it when saving.
- **Focus on a wrong image address:** this needs a new `inputRef` prop on `ImageUrlRow`. It changes nothing visible.

## Decision Outcome

Chosen option: "B. React Hook Form" with the Zod resolver, because the decision-maker wants a library to handle forms instead
of handwritten code.

### Consequences

- Good, because both forms work the same way, with less code of our own.
- Good, because focus on the first invalid field comes with the library.
- Good, because a field's message goes away as soon as its value is valid.
- Bad, because it adds two runtime dependencies and 13.7 kB (gzip), loaded with the pages that have a form.
- Bad, because validation becomes asynchronous, so 3 login tests have to wait for their messages.
- Neutral, because the form's look and its Figma design don't change.

### Confirmation

- The 20 login form tests pass, and only the 3 named above change, to wait for the result.
- A new login form test checks that a field's message goes away once the value is valid, without another submit.
- Product form tests cover each rule, an empty price, the price as a number, and adding and removing images.
- Lint, types and the login stories pass.

## Pros and Cons of the Options

### A. No library

- Good, because it has no dependency and is fully tested.
- Bad, because reading, errors, focus and lists are ours to write for every form.

### B. React Hook Form

- Good, because `register` works with our inputs as they are.
- Good, because a product form with four fields and an image list worked in the trial: all its rules, the price as a number,
  and removing a row without losing the others.
- Neutral, because `watch` can show old values with the React Compiler. The app doesn't use the compiler.
  _Note (2026-12-20): it does now ([ADR 00017](00017-react-compiler.md)). The app doesn't use `watch`._
- Bad, because it doesn't block double submits.

### C. Formik

- Good, because its model is simple and well known.
- Bad, because its built-in schema support is for Yup, so Zod is connected by hand.
- Bad, because it doesn't focus the first invalid field.

### D. TanStack Form

- Good, because it supports Zod without an adapter.
- Bad, because every field needs a render function, which makes short forms long.
- Bad, because it leaves focus to the app, and says so in its docs.

### E. Base UI's `Form`

- Good, because it's already installed.
- Bad, because our `Field` would have to be rebuilt on Base UI's.
- Bad, because it has no resolver for Zod.

## More Information

Sources read on 2026-12-19:

- React Hook Form: [useForm](https://react-hook-form.com/docs/useform),
  [handleSubmit](https://react-hook-form.com/docs/useform/handlesubmit),
  [setError](https://react-hook-form.com/docs/useform/seterror),
  [useFieldArray](https://react-hook-form.com/docs/usefieldarray) and the [FAQs](https://react-hook-form.com/faqs)
- [React Hook Form resolvers](https://github.com/react-hook-form/resolvers), partly as a summary
- Formik: [repository](https://github.com/jaredpalmer/formik) and
  [validation guide](https://formik.org/docs/guides/validation)
- TanStack Form: [validation](https://tanstack.com/form/latest/docs/framework/react/guides/validation) and
  [focus management](https://tanstack.com/form/latest/docs/framework/react/guides/focus-management)
- Base UI: [Form](https://base-ui.com/react/components/form) and
  [forms handbook](https://base-ui.com/react/handbook/forms), partly as a summary
- The npm registry, for versions, release dates, peer dependencies and downloads

Not verified:

- The trials ran in jsdom, not in a real browser or with a screen reader.
- The product form was tried only with React Hook Form.
- Whether Formik is still maintained. Its repository doesn't say, so the release date is the only evidence used.
- Downloads include other projects' dependencies, so they show how common a library is, not how many people chose it.

Related: [ADR 00003](00003-architecture-linter.md), [ADR 00006](00006-validation-library.md) and
[ADR 00009](00009-ui-component-library.md).
