# Handwritten API Client Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Orval-generated API client with a small handwritten one that checks every response with Zod.

**Architecture:** One `request(path, schema, options)` function adds the token, calls `fetch`, checks the response and turns every failure into an `ApiError`. `auth.ts` and `products.ts` hold the response schemas and one short method per endpoint. No page uses the client yet.

**Tech Stack:** TypeScript 6.0.3, native `fetch`, Zod 4.6.7, Vitest 5.1.2

**Spec:** `.ADL/00005-api-client.md` and `.ADL/00006-validation-library.md`

## Global Constraints

- npm only, with exact versions (`.npmrc` has `save-exact=true`). Commit `package-lock.json`.
- Product and category requests use `/auth/products`. Updates use PATCH. `select` and `delay` aren't offered.
- A cancelled request always keeps its own error. Every other failure is an `ApiError`.
- Response schemas list only the fields the app uses.
- Committed tests never call the real DummyJSON.
- `eslint.config.js` requires braces on every `if`. Prettier uses 4 spaces and single quotes.
- Commit on `development`. Don't push.
- Stage files by name. This plan stays untracked.

## Review Focus

Cases the ADRs don't spell out, each with a test in the task named:

1. A wrong password shows the API's own message, "Invalid credentials" (Task 3).
2. The connection drops halfway through a successful response: `ApiError`, not a raw `TypeError` (Task 2).
3. An error response whose `message` is missing or isn't text: the general message, never "[object Object]" (Task 2).
4. A successful response with an empty body: `ApiError` (Task 2).
5. A product with no images still loads (Task 3, the `product` fixture has `images: []`).

## Files

| File                                      | Responsibility                                                 |
| ----------------------------------------- | -------------------------------------------------------------- |
| `package.json`, `package-lock.json`       | `vitest`, `zod` and the `test` script                          |
| `.husky/pre-commit`                       | Also runs the tests                                            |
| `eslint.boundaries.js`                    | The client rule covers the `lib/api-client/` folder (restored) |
| `src/lib/api-error.ts`, `src/lib/auth.ts` | Restored unchanged                                             |
| `src/lib/api-client/request.ts`           | Base URL, token, response check, errors                        |
| `src/lib/api-client/auth.ts`              | `login`                                                        |
| `src/lib/api-client/products.ts`          | Product and category methods and their types                   |
| `src/lib/api-client/*.test.ts`            | One test file for each of the three                            |

---

### Task 1: Start from the commit before Orval, and add Vitest

**Files:**

- Modify: `package.json`, `package-lock.json`

**Interfaces:**

- Produces: `npm test`, and the branch `backup/orval-client`, which holds the old client.

- [ ] **Step 1: Keep the old client on a backup branch**

```bash
git status --short          # expected: only ?? docs/
git branch backup/orval-client
git log --oneline -1 backup/orval-client   # expected: 941060f feat: add a generated API client for DummyJSON
```

- [ ] **Step 2: Move `development` back one commit**

Going back means Orval never has to be uninstalled. `--keep` stops if it would overwrite a local change.

Run: `git reset --keep HEAD~1 && npm install`
Expected: HEAD is `3304893`, and `orval.config.ts`, `openapi/` and `src/lib/` are gone.

- [ ] **Step 3: Install Vitest and add the script**

```bash
npm install -D vitest@5.1.2
npm pkg set scripts.test="vitest run"
```

Vitest reads `vite.config.ts`, including the `@/` alias. It needs no config of its own.

- [ ] **Step 4: Check that it starts**

Run: `npx vitest run --passWithNoTests`
Expected: "No test files found, exiting with code 0". Without the flag it exits with 1, so the pre-commit hook runs the tests only from Task 2.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add Vitest"
```

---

### Task 2: `request`, with checked responses and both review bugs fixed

**Files:**

- Restore: `eslint.boundaries.js`, `src/lib/api-error.ts`, `src/lib/auth.ts`
- Modify: `src/lib/api-client/request.ts` (restored first), `.husky/pre-commit`, `package.json`, `package-lock.json`
- Test: `src/lib/api-client/request.test.ts`

**Interfaces:**

- Consumes: `new ApiError(message: string, status: number | null, options?: ErrorOptions)`, `getAccessToken(): string | null` and `setAccessToken(token: string | null): void`, all restored in Step 1.
- Produces: `request<T>(path: string, schema: z.ZodType<T>, options?: RequestInit): Promise<T>`

- [ ] **Step 1: Restore the parts that stay, and install Zod**

```bash
git checkout backup/orval-client -- eslint.boundaries.js src/lib/api-error.ts src/lib/auth.ts src/lib/api-client/request.ts
npm install zod@4.6.7
```

- [ ] **Step 2: Add the `schema` parameter to `request`, without using it yet**

It goes between `path` and `options`. The tests can then call the new signature, so they fail because of the behaviour.

- [ ] **Step 3: Write the tests in `src/lib/api-client/request.test.ts`**

```ts
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as z from 'zod';
import { setAccessToken } from '../auth';
import { request } from './request';

const schema = z.object({ id: z.number() });
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    fetchMock.mockReset();
    setAccessToken(null);
    vi.unstubAllGlobals();
});

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status });

const sentHeaders = () => new Headers(fetchMock.mock.calls[0][1]?.headers);

test('returns only the fields in the schema', async () => {
    fetchMock.mockResolvedValue(json({ id: 1, extra: 'dropped' }));
    expect(await request('/x', schema)).toEqual({ id: 1 });
    expect(fetchMock.mock.calls[0][0]).toBe('https://dummyjson.com/x');
});

test('sends the token when there is one', async () => {
    setAccessToken('abc');
    fetchMock.mockResolvedValue(json({ id: 1 }));
    await request('/x', schema);
    expect(sentHeaders().get('Authorization')).toBe('Bearer abc');
});

test('sends no Authorization header without a token', async () => {
    fetchMock.mockResolvedValue(json({ id: 1 }));
    await request('/x', schema);
    expect(sentHeaders().has('Authorization')).toBe(false);
});

test('marks a body as JSON', async () => {
    fetchMock.mockResolvedValue(json({ id: 1 }));
    await request('/x', schema, { method: 'POST', body: '{}' });
    expect(sentHeaders().get('Content-Type')).toBe('application/json');
});

test.each([
    [
        401,
        JSON.stringify({ message: 'Invalid/Expired Token!' }),
        'Invalid/Expired Token!',
    ],
    [502, '<html>Bad gateway</html>', 'The request failed (502).'],
    [
        500,
        JSON.stringify({ message: { code: 1 } }),
        'The request failed (500).',
    ],
    [500, 'null', 'The request failed (500).'],
])(
    'a %i with the body %s gives the message "%s"',
    async (status, body, message) => {
        fetchMock.mockResolvedValue(new Response(body, { status }));
        await expect(request('/x', schema)).rejects.toMatchObject({
            name: 'ApiError',
            status,
            message,
        });
    },
);

test('a network failure has no status', async () => {
    const cause = new TypeError('Failed to fetch');
    fetchMock.mockRejectedValue(cause);
    await expect(request('/x', schema)).rejects.toMatchObject({
        name: 'ApiError',
        status: null,
        message: 'Could not reach the server.',
        cause,
    });
});

test.each([
    ['HTML', '<html></html>'],
    ['an empty body', ''],
    ['a missing field', '{}'],
    ['a wrong type', '{"id":"1"}'],
])('a 200 with %s is an ApiError', async (_, body) => {
    fetchMock.mockResolvedValue(new Response(body));
    await expect(request('/x', schema)).rejects.toMatchObject({
        name: 'ApiError',
        status: 200,
        message: 'The server sent an unexpected response.',
        cause: expect.any(Error),
    });
});

test('a connection lost while reading a 200 body is an ApiError', async () => {
    const body = new ReadableStream({
        start: (c) => c.error(new TypeError('terminated')),
    });
    fetchMock.mockResolvedValue(new Response(body));
    await expect(request('/x', schema)).rejects.toMatchObject({
        name: 'ApiError',
        status: 200,
    });
});

// Behaves like fetch: the body fails with the signal's reason when it's cancelled.
const unfinishedResponse = (status: number, signal: AbortSignal) =>
    new Response(
        new ReadableStream({
            start: (c) =>
                signal.addEventListener('abort', () => c.error(signal.reason)),
        }),
        { status },
    );

test.each([200, 500])(
    'cancelling while the body of a %i is being read stays a cancellation',
    async (status) => {
        const controller = new AbortController();
        fetchMock.mockResolvedValue(
            unfinishedResponse(status, controller.signal),
        );
        const result = request('/x', schema, { signal: controller.signal });
        setTimeout(() => controller.abort());
        await expect(result).rejects.toMatchObject({ name: 'AbortError' });
    },
);

test('cancelling before the response arrives stays a cancellation', async () => {
    fetchMock.mockImplementation(async (_, options) => {
        options?.signal?.throwIfAborted();
        return json({ id: 1 });
    });
    await expect(
        request('/x', schema, { signal: AbortSignal.abort() }),
    ).rejects.toMatchObject({ name: 'AbortError' });
});
```

- [ ] **Step 4: Run them and see the bugs**

Run: `npm test`
Expected: 9 failed, 8 passed. The failures include both bugs from the review:

- "cancelling while the body of a 500 is being read" gets an `ApiError` instead of an `AbortError`
- "a 200 with HTML" gets a `SyntaxError` instead of an `ApiError`

- [ ] **Step 5: Finish `request.ts`**

- Check the JSON of a successful response with `schema.parse`. If reading or checking fails, throw `ApiError('The server sent an unexpected response.', response.status, { cause })`.
- Read an error message with the schema `z.object({ message: z.string() })`. If that fails, use `The request failed (<status>).`
- A network failure stays `ApiError('Could not reach the server.', null, { cause })`.
- Call `options.signal?.throwIfAborted()` before throwing any `ApiError`. That one line keeps cancellations as they are in all three places.
- Set `Content-Type: application/json` when `options.body` is set.

- [ ] **Step 6: Run the tests again**

Run: `npm test`
Expected: 17 passed.

- [ ] **Step 7: Run the tests before every commit**

In `.husky/pre-commit`, replace the `# TODO` line and `# npm test` with `npm test`.

- [ ] **Step 8: Check and commit**

Run: `npm run format && npm run lint && npm run build`
Expected: no errors.

```bash
git add .husky/pre-commit eslint.boundaries.js package.json package-lock.json src/lib
git commit -m "feat: add a handwritten API client for DummyJSON"
```

---

### Task 3: The login, product and category methods

**Files:**

- Create: `src/lib/api-client/auth.ts`, `src/lib/api-client/products.ts`
- Test: `src/lib/api-client/auth.test.ts`, `src/lib/api-client/products.test.ts`

**Interfaces:**

- Consumes: `request` from Task 2.
- Produces, in `auth.ts`:
    - `type LoginResponse = { accessToken: string; firstName: string; lastName: string }`
    - `login(credentials: { username: string; password: string }): Promise<LoginResponse>`
- Produces, in `products.ts`:
    - `type Product = { id: number; title: string; description: string; category: string; price: number; images: string[]; thumbnail: string }`
    - `type Category = { slug: string; name: string }`
    - `type ProductInput = Omit<Product, 'id' | 'thumbnail'>`, the fields in the brief's product form
    - `type ProductWriteResult`: a `Product` where only `id` is required
    - `getProducts(signal?: AbortSignal): Promise<Product[]>`
    - `getProduct(id: number, signal?: AbortSignal): Promise<Product>`
    - `getCategories(signal?: AbortSignal): Promise<Category[]>`
    - `addProduct(product: ProductInput): Promise<ProductWriteResult>`
    - `updateProduct(id: number, changes: Partial<ProductInput>): Promise<ProductWriteResult>`
    - `deleteProduct(id: number): Promise<{ id: number }>`

- [ ] **Step 1: Write the tests in `src/lib/api-client/auth.test.ts`**

```ts
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { login } from './auth';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
});

test('login returns the token and the name', async () => {
    const user = {
        accessToken: 'abc',
        firstName: 'Emily',
        lastName: 'Johnson',
    };
    fetchMock.mockResolvedValue(
        new Response(JSON.stringify({ ...user, refreshToken: 'def' })),
    );
    const credentials = { username: 'emilys', password: 'emilyspass' };
    expect(await login(credentials)).toEqual(user);
    expect(fetchMock).toHaveBeenCalledWith(
        'https://dummyjson.com/auth/login',
        expect.objectContaining({
            method: 'POST',
            body: JSON.stringify(credentials),
        }),
    );
});

test('login passes on the message for a wrong password', async () => {
    fetchMock.mockResolvedValue(
        new Response('{"message":"Invalid credentials"}', { status: 400 }),
    );
    await expect(
        login({ username: 'emilys', password: 'x' }),
    ).rejects.toMatchObject({
        name: 'ApiError',
        status: 400,
        message: 'Invalid credentials',
    });
});
```

- [ ] **Step 2: Write the tests in `src/lib/api-client/products.test.ts`**

```ts
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
    addProduct,
    deleteProduct,
    getCategories,
    getProduct,
    getProducts,
    updateProduct,
} from './products';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
});

const respond = (body: unknown) =>
    fetchMock.mockResolvedValue(new Response(JSON.stringify(body)));

const sent = () => {
    const [url, options] = fetchMock.mock.calls[0];
    const body = options?.body;
    return {
        path: String(url).replace('https://dummyjson.com', ''),
        method: options?.method ?? 'GET',
        body: typeof body === 'string' ? JSON.parse(body) : undefined,
    };
};

const product = {
    id: 1,
    title: 'Mascara',
    description: 'Black',
    category: 'beauty',
    price: 9.99,
    images: [],
    thumbnail: 'https://x.dev/a.png',
};
const input = {
    title: 'Mascara',
    description: 'Black',
    category: 'beauty',
    price: 9.99,
    images: ['https://x.dev/a.png'],
};

test('getProducts loads the whole list', async () => {
    respond({ products: [product], total: 1, skip: 0, limit: 1 });
    expect(await getProducts()).toEqual([product]);
    expect(sent()).toMatchObject({
        path: '/auth/products?limit=0',
        method: 'GET',
    });
});

test('one invalid product fails the whole list', async () => {
    respond({ products: [product, { ...product, price: undefined }] });
    await expect(getProducts()).rejects.toMatchObject({
        name: 'ApiError',
        status: 200,
    });
});

test('getProduct loads one product', async () => {
    respond(product);
    expect(await getProduct(1)).toEqual(product);
    expect(sent()).toMatchObject({ path: '/auth/products/1', method: 'GET' });
});

test('getCategories returns slugs and names', async () => {
    respond([{ slug: 'beauty', name: 'Beauty', url: 'https://x.dev' }]);
    expect(await getCategories()).toEqual([{ slug: 'beauty', name: 'Beauty' }]);
    expect(sent().path).toBe('/auth/products/categories');
});

test('addProduct accepts a response with only some of the fields', async () => {
    respond({ id: 195, title: 'Mascara' });
    expect(await addProduct(input)).toEqual({ id: 195, title: 'Mascara' });
    expect(sent()).toEqual({
        path: '/auth/products/add',
        method: 'POST',
        body: input,
    });
});

test('updateProduct sends only the changes', async () => {
    respond({ id: 1, price: 5 });
    expect(await updateProduct(1, { price: 5 })).toEqual({ id: 1, price: 5 });
    expect(sent()).toEqual({
        path: '/auth/products/1',
        method: 'PATCH',
        body: { price: 5 },
    });
});

test('deleteProduct returns the id', async () => {
    respond({ ...product, isDeleted: true });
    expect(await deleteProduct(1)).toEqual({ id: 1 });
    expect(sent()).toMatchObject({
        path: '/auth/products/1',
        method: 'DELETE',
    });
});
```

- [ ] **Step 3: Run them to see them fail**

Run: `npm test`
Expected: both new files fail, because `./auth` and `./products` don't exist. The 17 tests from Task 2 pass.

- [ ] **Step 4: Write `auth.ts` and `products.ts`**

- Make every type with `z.infer`, except `ProductInput`, which comes from `Product`. Don't write a shape twice.
- The write result is `productSchema.partial().required({ id: true })`.
- `getProducts` uses `?limit=0`, which returns every product. The brief wants filters and page counts to cover the whole matching set, and DummyJSON can't combine search with a category.

- [ ] **Step 5: Run the tests again**

Run: `npm test`
Expected: 26 passed, in 3 files.

- [ ] **Step 6: Try it once against the live API**

Write a temporary `src/lib/api-client/live.test.ts` with a 60-second timeout, run only that file, then delete it. It checks that:

- `getProducts()` without a token fails with status 401 and "Access Token is required"
- `login` with `emilys` / `emilyspass` works, and its token goes to `setAccessToken`
- `getProducts()` returns 194 products, and `getCategories()` returns at least one category
- `getProduct(1)`, `addProduct`, `updateProduct(1, ...)` and `deleteProduct(1)` succeed
- `updateProduct(195, ...)` fails with status 404

Run: `npx vitest run src/lib/api-client/live.test.ts`
Expected: passes. Then `git status --short` doesn't list `live.test.ts`.

- [ ] **Step 7: Check the lint rule**

Create `src/app/tmp-check.ts` containing `export { getProducts } from '@/lib/api-client/products';`, then run `npx eslint src/app/tmp-check.ts`.
Expected: "Only a feature's api/ folder may import the API client". Delete the file.

- [ ] **Step 8: Check everything and amend the client commit**

Run: `npm run format && npm run lint && npm run build && npm test`
Expected: no errors, 26 tests passed.

```bash
git add src/lib/api-client
git commit --amend --no-edit
git grep -il orval -- ':!.ADL'    # expected: no output
git log --oneline -4
```

Expected log, newest first:

```text
feat: add a handwritten API client for DummyJSON
chore: add Vitest
docs: add ADR 00006, use Zod to validate API responses and forms
docs: add ADR 00005, use native fetch with a handwritten API client
```

## Not in this plan

- **Form schemas.** They come with the login and product form pages.
- **Where the token is kept, and what happens after a 401.** That needs the token-storage ADR. `auth.ts` keeps the token in memory for now.
- **The size Zod adds to the app.** No page uses the client yet, so the bundle stays the same. Check it with the login page.
- **Deleting `backup/orval-client`.** Only when the user asks.
