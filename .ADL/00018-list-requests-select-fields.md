---
status: accepted # proposed | accepted | rejected | deprecated | superseded by ADR-NNNNN
date: 2026-12-21 # when the record was last updated
decision-makers: pawel
---

# 00018. Ask DummyJSON for only the list's fields with `select`

## Context and Problem Statement

The three list requests, `getProducts`, `getProductPage` and `searchProducts`, ask DummyJSON for every field of every
product. The schema keeps seven of them and drops the rest, and the list reads only five: `id`, `title`, `category`,
`price` and `thumbnail`. The full list is loaded often: for a price range, after any local change and when a product form
opens, and a search loads every match with `limit=0` ([ADR 00007](00007-data-layer.md)).

[ADR 00005](00005-api-client.md) left `select` out of the client and named the way to add it: "`select` isn't offered. If
it's ever needed, that method gets its own return type." ADR 00007 measured `select` with the seven fields on 2026-12-17
(17.7 KB instead of 46 KB compressed) and didn't use it.

Should the list requests ask DummyJSON for only the fields the list uses?

This record doesn't supersede ADR 00005. It takes the path that record named.

## Requirements

From the brief:

- "Use DummyJSON's documented product endpoints and parameters where applicable."
- Search results match the title, and filters, sorting and paging cover the whole matching result set.

From the decision-maker (2026-12-21):

- The three list requests ask DummyJSON for only the fields the list uses.
- `getProduct`, the writes and their schemas stay as they are.

From the plan of 2026-12-21 (`docs/superpowers/plans/2026-12-21-list-select-fields.md`), which the decision-maker
approved:

- The `select` value is derived from the schema, without `id`, which DummyJSON always sends:
  `title,category,price,thumbnail`. So the request and the schema can't drift apart.

From earlier records:

- A method that uses `select` gets its own return type, so the types say what each endpoint really returns (ADR 00005).
- Every response is checked, and Zod drops the fields a schema doesn't name. A required field that's missing fails the
  whole request ([ADR 00006](00006-validation-library.md)).
- `model/` can't import `lib/` ([ADR 00003](00003-architecture-linter.md)), so a new type exists in both, and TypeScript
  compares them, as it does for `Product` (ADR 00005).
- Local changes keep whole products, and an edit is built from the form's values on top of `getProduct` (ADR 00007).

Inferred:

- _(inferred)_ Nothing changes for the user: the same rows, images, order, totals and search results.
- _(inferred)_ The details page and the forms still get every field they show.
- _(inferred)_ No UI change, so nothing changes in Figma or in the stories.

### What the live API does

Measured on 2026-12-21 with curl, in bytes of the response body. Compressed means Brotli: asked with
`Accept-Encoding: gzip, br`, DummyJSON answered with `Content-Encoding: br`.

| Request                                     | Every field, raw | Compressed | With `select`, raw | Compressed |
| ------------------------------------------- | ---------------- | ---------- | ------------------ | ---------- |
| `/products?limit=0`, 194 products           | 306,438          | 43,801     | 34,945             | 5,209      |
| `/products?limit=10&skip=0`, the first view | 15,505           | 3,326      | 1,786              | 454        |
| `/products/search?q=phone&limit=0`, 23      | 37,282           | 6,348      | 4,181              | 704        |

`select` here is `title,category,price,thumbnail`. On 2026-12-17, ADR 00007 measured the full list at 46 KB compressed
with every field, and 17.7 KB with the seven fields of today's schema.

- With the demo login's token, `select=title,price,category,thumbnail` is honoured on `/auth/products`,
  `/auth/products/category/beauty`, `/auth/products/search?q=phone` and `/auth/products?...&sortBy=price&order=desc`.
- `id` is always returned, without being selected.
- The encoded form, `select=title%2Ccategory%2Cprice%2Cthumbnail`, which `URLSearchParams` sends, works too.
- **Search still matches descriptions.** `/search?q=phone` with `select` still returns "Apple AirPods Max Silver", a
  description-only match. On the public routes, the totals are the same with and without `select`: 23 for `phone` and 5
  for the category `beauty`.
- DummyJSON's products docs show `select` only on `/products`, under "Limit and skip products": "You can pass `select` as
  query params with comma-separated values to select specific data". On `/search` and `/category/{slug}` it works but
  isn't documented.

### What reads list data

Read in the code on 2026-12-21:

- The table and the cards show the image (`thumbnail`), the title, the category and the price.
- Filters and sorting use the title, the category and the price. The delete dialog uses the title.
- An edited product is built from the form's values on top of `getProduct`, not from a list row.
- The details page and the forms load the whole product with `getProduct`. Nothing seeds them from a list row.

So no list row's `description` or `images` is ever read.

## Open Questions

1. **Does `select` change which products a search returns, or any total?**
   _Answer (2026-12-21, measured): no. See "What the live API does". The app's own title filter still applies._
2. **What happens if DummyJSON stops honouring `select` on `/search` or `/category`, where it isn't documented?** If it
   ignores `select`, every field comes back and the schema drops the extra ones: the app works, only the download is
   larger. If it drops a selected field, the list request fails its schema check and shows the error state, as any broken
   response does today (ADR 00006). Is that risk acceptable?
   _Answer (2026-12-21, from the decision-maker): acceptable. In the worst case the download is larger, or the list
   shows its error state, which is easy to see._

## Considered Options

- **A. No `select`**, relying on compression. This is today's setup.
- **B. `select=title,category,price,thumbnail` on the three list requests**, which parse a new `ProductSummary` type
  (`id`, `title`, `category`, `price`, `thumbnail`). `getProduct` keeps the whole product.
- **C. `select` on every product request**, `getProduct` included, each with the fields its caller uses.

|                                      | A. No `select`        | B. The list requests   | C. Every product request        |
| ------------------------------------ | --------------------- | ---------------------- | ------------------------------- |
| Full list, compressed (2026-12-21)   | 43.8 KB               | 5.2 KB                 | 5.2 KB                          |
| First view, one page of 10           | 3.3 KB                | 0.45 KB                | 0.45 KB                         |
| One product (`/products/1`), compr.  | 0.72 KB               | 0.72 KB                | 0.34 KB                         |
| Product types in the client          | 1 (and write results) | 2: product and summary | 2, and a field list per request |
| Change to the list's model functions | None                  | They take summaries    | Same as B                       |

The size for one product in C selects the fields of `productWithFactsSchema` in
`src/lib/api-client/products/schemas.ts`: the seven of `productSchema` and five facts.

A middle way was ruled out: `select` with the seven fields the schema names today. It needs no new type, but every list
row would still carry the `description` and `images` that nothing in the list reads. ADR 00007 measured it at 17.7 KB,
against 5.2 KB for B.

## Recommendation

**Option B**, `select` on the three list requests, with a `ProductSummary` type.

- The full list shrinks from 43.8 KB to 5.2 KB compressed, and from 306 KB to 35 KB that the browser parses. That's the
  request behind a price range, every local change and every form that opens. A search shrinks by as much.
- It's the path ADR 00005 named: the methods that use `select` get their own return type.
- The types say what the list really receives. TypeScript stops a list component from reading `description` or
  `images`, and the schema drops anything that wasn't selected.
- The details page and the forms don't change. They still load the whole product with `getProduct`.
- If DummyJSON ignores `select` one day, the app still works (open question 2).

Why not the others:

- **A** is a fair choice. 44 KB compressed is small, and the client keeps one product type. Choose A if a second type
  costs more than the download it saves.
- **C** saves about 0.4 KB on each product opened, while the details page and the forms need every field the schema
  names. `getProduct` would need its own field list, kept in step with `productWithFactsSchema` and its facts.

## Decision Outcome

Chosen option: "B. `select` on the three list requests", with `select=title,category,price,thumbnail` and a
`ProductSummary` type, as recommended (decided 2026-12-21): the requests that load many products download about 88%
less, and it takes the path ADR 00005 named. The decision-maker accepted the risk of `select` being undocumented on
`/search` and `/category/{slug}`: the worst case is a larger download, or an error state that's easy to see (open
question 2).

The decision-maker accepted this record on 2026-12-21.

### Consequences

- Good, because the full list and every search download about 88% less.
- Good, because a list row can't carry, or be read for, fields that weren't asked for.
    > Note (2026-12-21): more exactly, a list row can't be read for them. Rows of products created or edited in this
    > session carry every field, but the types stop list code from reading those fields (see the last Neutral point).
- Bad, because there are two product types, `Product` and `ProductSummary`, in `lib/` and again in `model/`.
- Bad, because `select` on `/search` and `/category/{slug}` relies on behaviour DummyJSON doesn't document.
- Neutral, because the tests that compare exact list URLs change, and the fake API has to ignore `select`. It returns
  every field, and the schemas drop the ones that weren't selected, as they would with DummyJSON.
- Neutral, because local changes keep whole products. A whole product is also a summary, so it fits into the list
  unchanged.

### Confirmation

- Tests in `src/lib/api-client/products/api.test.ts` assert that `getProducts`, `getProductPage` and `searchProducts`
  send `select=title%2Ccategory%2Cprice%2Cthumbnail`, and that an answer with only the selected fields passes the
  schema of each.
- The type check, `npx tsc -b`, passes, so no list component reads a field that a summary doesn't have.
- `npm run lint`, `npm test` and `npm run build` pass.
- In the running app: the default list and a price range show images, titles, categories and prices, and their requests
  carry `select`. A product's details page still shows its description and its gallery.

## Pros and Cons of the Options

### A. No `select`

- Good, because nothing changes, and there's one product type.
- Good, because it uses no parameter that DummyJSON doesn't document on `/search` and `/category`.
- Bad, because every full list and every search downloads descriptions and image lists that the list never reads.

### B. `select` on the three list requests

- Good, because the requests that load many products are the ones that shrink, by about 88%.
- Good, because it uses a parameter that DummyJSON documents on `/products`, and that the brief asks for "where
  applicable".
- Bad, because there's a second product type in two places, and the list's model functions change their types.
- Bad, because on `/search` and `/category/{slug}`, `select` works but isn't documented.

### C. `select` on every product request

- Good, because no request downloads a field the app doesn't use.
- Bad, because one product saves only about 0.4 KB, while the details page and the forms need every field the schema
  names.
- Bad, because `getProduct` needs its own field list, which has to change with every fact the details page shows.

## More Information

Sources read on 2026-12-21:

- DummyJSON's [Products docs](https://dummyjson.com/docs/products), "Limit and skip products", for `select`.
- The live API. The `/auth` routes with `select` were checked with the demo login. Every size and total was measured
  on the public `/products` routes, without a login.
- The code: `src/lib/api-client/products/schemas.ts` and `api.ts`, `src/features/products/model/product.ts`,
  `src/features/products/hooks/use-product-details.ts`, and the list components.

Not verified:

- `select` on the `/auth` routes was checked once, with the demo login. Only the public routes, which serve the same
  data (ADR 00005), were checked again.
- The compressed sizes vary a little between requests: the full list with `select` measured between 5,209 and 5,275
  bytes. Load times weren't measured.
- How much a browser downloads depends on the compression it asks for. Gzip gave 46,105 and 5,173 bytes for the full
  list. ADR 00007's 46 KB matches the gzip size, so its 17.7 KB was probably gzip too, but that record doesn't say.
- Whether DummyJSON will keep honouring `select` on `/search` and `/category/{slug}`.

Related: [ADR 00005](00005-api-client.md), which named this path and has a note about this record,
[ADR 00006](00006-validation-library.md), [ADR 00007](00007-data-layer.md), whose size table has a note too, and
[ADR 00003](00003-architecture-linter.md).
