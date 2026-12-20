import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { Product } from '@/features/products/model/product';
import {
    getLocalChange,
    recordChange,
} from '@/features/products/stores/local-changes-store';
import { reportUnauthorized } from '@/lib/auth';
import { createFakeDummyJson } from '@/testing/fake-dummyjson';
import products from '@/testing/fixtures/products.json';
import { productsWithFacts } from '@/testing/fixtures/products-with-facts';
import {
    fillForm,
    formValues,
    listedTitles,
    openApp,
    settle,
    signIn,
    toastButton,
    toasts,
} from '@/testing/open-app';
import { preloadRoutes } from '@/testing/preload-routes';
import { routes } from '../router';

// Page 2 of the groceries, by price: 27 products, from Tissue Paper Box (2.49) to Honey Jar (6.99). Eggs cost 2.99.
const LIST = '/?category=groceries&sortBy=price&page=2';
const LIST_COUNT = 'Showing 11–20 of 27 products';
const eggs = products.find(({ title }) => title === 'Eggs')!;
const FORM = `/products/${eggs.id}/edit`;
const API = `/auth/products/${eggs.id}`;
const FULL_LIST = 'GET /auth/products?limit=0';

const asTyped = ({ title, price, category, description, images }: Product) => ({
    title,
    price: String(price),
    category,
    description,
    images,
});
const change = { title: 'Duck Eggs', price: 3.1 };
const typed = { ...asTyped(eggs), title: 'Duck Eggs', price: '3.1' };

const UPDATED =
    'Product updated: Duck Eggs is saved for this session only. DummyJSON does not keep the change.';
const NOT_UPDATED =
    'Product not updated: The changes to Eggs were undone. "Try again" opens the form with what you typed.';

beforeAll(() => preloadRoutes(routes), 30_000);
afterEach(() => {
    vi.useRealTimers();
});

const findPage = () =>
    screen.findByRole('heading', { level: 1, name: 'Edit product' });
const SAVE = { name: /^(Save changes|Saving…)$/ };
const saveButton = () => screen.getByRole('button', SAVE);
/** Waits for the form, and not only for the page around it. */
const findForm = () => screen.findByRole('button', SAVE);
const findChangedRow = () => screen.findByRole('link', { name: 'Duck Eggs' });
const link = (name: string) => screen.getByRole('link', { name });
const button = (name: string) => screen.getByRole('button', { name });

type App = ReturnType<typeof openApp>;

/** Opens the list and presses "Edit" at Eggs. */
async function openFromList(fake = createFakeDummyJson()) {
    const app = openApp(['/products/1', LIST], fake);
    await screen.findByText(LIST_COUNT);
    await app.user.click(link('Edit Eggs'));
    await findForm();
    return app;
}

/** Saves `change` with a request that stays open until the returned function is called. */
async function save(app: App) {
    await fillForm(app.user, change);
    const release = app.fake.hold('PATCH', API);
    await app.user.click(saveButton());
    await waitFor(() => expect(app.requests('PATCH')).toHaveLength(1));
    return () => act(async () => release());
}

/** Comes back to the window when the responses are no longer fresh, so the open page loads its data again. */
function returnToWindow() {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 11_000 });
    act(() => void window.dispatchEvent(new Event('visibilitychange')));
}

test('the form starts with the product', async () => {
    const app = await openFromList();
    expect(await findPage()).toBeVisible();
    expect(app.url()).toBe(FORM);
    expect(formValues()).toEqual(asTyped(eggs));
});

test('the full list loads once, when the form can be saved', async () => {
    const app = openApp(FORM);
    await findForm();
    await settle();
    expect(app.requests(FULL_LIST)).toEqual([]);

    await fillForm(app.user, change);
    await settle();
    expect(app.requests(FULL_LIST)).toHaveLength(1);
});

test('a form that opens with typed values loads the full list at once', async () => {
    const app = openApp('/products/1');
    await act(() =>
        app.router.navigate(FORM, {
            state: { from: LIST, values: { ...eggs, ...change } },
        }),
    );
    await findForm();
    await waitFor(() => expect(app.requests(FULL_LIST)).toHaveLength(1));
});

test('a product with facts is saved with the form fields only', async () => {
    const app = await openFromList(createFakeDummyJson(productsWithFacts));
    const send = vi.spyOn(globalThis, 'fetch');
    const answer = await save(app);
    await answer();
    const patch = send.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(Object.keys(JSON.parse(String(patch?.[1]?.body))).sort()).toEqual([
        'category',
        'description',
        'images',
        'price',
        'title',
    ]);
    const stored = getLocalChange(eggs.id);
    expect(stored?.kind).toBe('edited');
    expect(
        Object.keys(stored?.kind === 'edited' ? stored.product : {}).sort(),
    ).toEqual([
        'category',
        'description',
        'id',
        'images',
        'price',
        'thumbnail',
        'title',
    ]);
});

test('a change is in the list before the answer, and a toast confirms it', async () => {
    const app = await openFromList();
    const answer = await save(app);

    await findChangedRow();
    expect(app.url()).toBe(LIST);
    expect(screen.getByText(LIST_COUNT)).toBeVisible();
    expect(listedTitles()).not.toContain('Eggs');
    for (const control of [
        link('Edit Duck Eggs'),
        button('Delete Duck Eggs'),
    ]) {
        expect(control).toHaveAttribute('aria-disabled', 'true');
    }
    expect(toasts()).toEqual([]);

    await answer();

    await waitFor(() => expect(toasts()).toEqual([UPDATED]));
    expect(link('Edit Duck Eggs')).toHaveAttribute('href', FORM);
    for (const control of [
        link('Edit Duck Eggs'),
        button('Delete Duck Eggs'),
    ]) {
        expect(control).not.toHaveAttribute('aria-disabled');
    }
    expect(app.requests('PATCH')).toEqual([`PATCH ${API}`]);

    // The list took the place of the form, so Back doesn't open the form again.
    await app.goBack();
    expect(app.url()).toBe(LIST);
    await app.goBack();
    expect(app.url()).toBe('/products/1');
});

test('a save that fails restores the list, and "Try again" brings back what was typed', async () => {
    const app = await openFromList();
    app.fake.failNext('PATCH', API, 500);
    const answer = await save(app);
    await findChangedRow();

    await answer();

    await screen.findByRole('link', { name: 'Eggs' });
    expect(listedTitles()).not.toContain('Duck Eggs');
    await waitFor(() => expect(toasts()).toEqual([NOT_UPDATED]));

    await app.user.click(toastButton());
    await findForm();
    expect(app.url()).toBe(FORM);
    expect(formValues()).toEqual(typed);
    expect(link('Back to products')).toHaveAttribute('href', LIST);

    await app.user.click(saveButton());
    await findChangedRow();
    expect(app.url()).toBe(LIST);
    await waitFor(() => expect(toasts()).toEqual([UPDATED]));
    expect(app.requests('PATCH')).toHaveLength(2);
});

test.each([
    ['the same product', 'Edit Eggs'],
    ['another product', 'Edit Milk'],
])(
    '"Try again" starts a new form when the form of %s is open',
    async (_, edit) => {
        const app = await openFromList();
        app.fake.failNext('PATCH', API, 500);
        const answer = await save(app);
        await findChangedRow();
        await answer();
        await waitFor(() => expect(toasts()).toEqual([NOT_UPDATED]));
        await app.user.click(link(edit));
        await findForm();
        await fillForm(app.user, { title: 'Something else' });

        await app.user.click(toastButton());

        await waitFor(() => expect(formValues()).toEqual(typed));
        await app.user.click(saveButton());
        await waitFor(() => expect(toasts()).toEqual([UPDATED]));
    },
);

test('two saves that fail each name their own product', async () => {
    const app = await openFromList();
    app.fake.failNext('PATCH', API, 500);
    app.fake.failNext('PATCH', '/auth/products/32', 500);
    const answerEggs = await save(app);
    await findChangedRow();
    await app.user.click(link('Edit Milk'));
    await findForm();
    await fillForm(app.user, { title: 'Oat Milk' });
    await app.user.click(saveButton());
    await waitFor(() =>
        expect(toasts()).toEqual([
            'Product not updated: The changes to Milk were undone. "Try again" opens the form with what you typed.',
        ]),
    );

    await answerEggs();

    await waitFor(() => expect(toasts()).toContain(NOT_UPDATED));
    expect(toasts()).toHaveLength(2);
});

test.each(['Back to products', 'Cancel'])(
    '%s leads to the list as it was, and saves nothing',
    async (name) => {
        const app = await openFromList();
        await fillForm(app.user, change);
        await app.user.click(link(name));
        await screen.findByText(LIST_COUNT);
        expect(app.url()).toBe(LIST);
        expect(listedTitles()).toContain('Eggs');
        expect(app.requests('PATCH')).toEqual([]);
    },
);

test.each([
    ['no state', undefined],
    ['a page that is not the list', { from: '/products/1' }],
])('with %s, the form leads to the plain list', async (_, state) => {
    const app = openApp('/products/1');
    await act(() => app.router.navigate(FORM, { state }));
    await findForm();
    expect(link('Back to products')).toHaveAttribute('href', '/');
    expect(link('Cancel')).toHaveAttribute('href', '/');

    await app.user.click(saveButton());

    await screen.findByText('Showing 1–10 of 194 products');
    expect(app.url()).toBe('/');
});

test('while the product is still being saved from before, it can not be saved again', async () => {
    const app = await openFromList();
    const answer = await save(app);
    await findChangedRow();
    await act(() => app.router.navigate(FORM));
    await findForm();
    expect(saveButton()).toHaveTextContent('Saving…');
    expect(saveButton()).toHaveAttribute('aria-disabled', 'true');

    await answer();

    await waitFor(() => expect(saveButton()).toHaveTextContent('Save changes'));
    expect(app.url()).toBe(FORM);
});

test('a product created in this session is edited without a request', async () => {
    const app = openApp('/?category=groceries&sortBy=price');
    act(() =>
        recordChange(-1, {
            kind: 'created',
            product: { ...eggs, id: -1, title: 'Banana Bread', price: 0.1 },
        }),
    );
    await app.user.click(
        await screen.findByRole('link', { name: 'Edit Banana Bread' }),
    );
    await findForm();
    expect(app.url()).toBe('/products/-1/edit');
    expect(formValues().title).toBe('Banana Bread');
    await fillForm(app.user, { title: 'Duck Eggs' });

    await app.user.click(saveButton());

    await findChangedRow();
    await waitFor(() => expect(toasts()).toEqual([UPDATED]));
    expect(app.requests('PATCH')).toEqual([]);
    expect(app.requests('GET /auth/products/-1')).toEqual([]);
});

// The last one is a product that was deleted in this session.
test.each(['abc', '1.5', '1e1', '%2016', '-1', '0', String(eggs.id)])(
    'the id %s is not found, without a request for it',
    async (id) => {
        const app = openApp('/products/1');
        act(() => recordChange(eggs.id, { kind: 'deleted' }));
        await act(() =>
            app.router.navigate(`/products/${id}/edit`, {
                state: { from: LIST },
            }),
        );

        expect(await screen.findByText('Product not found')).toBeVisible();
        expect(await findPage()).toBeVisible();
        for (const name of ['Back to products', 'Go to products']) {
            expect(link(name)).toHaveAttribute('href', LIST);
        }
        await settle();
        expect(new Set(app.fake.requests)).toEqual(
            new Set(['GET /auth/products/categories']),
        );
    },
);

test('a product that DummyJSON does not know is not found', async () => {
    openApp('/products/9999/edit');
    expect(await screen.findByText('Product not found')).toBeVisible();
});

test('the title and the way back also show while the product loads, and when that fails', async () => {
    const fake = createFakeDummyJson();
    const release = fake.hold('GET', API);
    fake.failNext('GET', API, 400);
    const { user } = openApp(FORM, fake);

    expect(await screen.findByText('Loading product…')).toBeVisible();
    expect(await findPage()).toBeVisible();
    expect(link('Back to products')).toBeVisible();

    await act(async () => release());
    expect(await screen.findByRole('alert')).toHaveTextContent(
        'Could not load the product',
    );
    expect(await findPage()).toBeVisible();
    expect(link('Back to products')).toBeVisible();

    await user.click(button('Try again'));
    await findForm();
    expect(formValues()).toEqual(asTyped(eggs));
    expect(screen.queryByRole('alert')).toBeNull();
});

test.each([
    ['', undefined],
    [' that fails', 400],
])('a refetch%s keeps what was typed', async (_, status) => {
    const server: Product[] = [...products];
    const app = await openFromList(createFakeDummyJson(server));
    await fillForm(app.user, change);
    expect(app.requests(`GET ${API}`)).toHaveLength(1);
    server[server.indexOf(eggs)] = { ...eggs, title: 'New on the server' };
    if (status !== undefined) {
        app.fake.failNext('GET', API, status);
    }

    returnToWindow();
    await waitFor(() => expect(app.requests(`GET ${API}`)).toHaveLength(2));
    await settle();

    expect(formValues()).toEqual(typed);
    expect(screen.queryByRole('alert')).toBeNull();
});

const loginAddress = (from: string) =>
    `/login?${new URLSearchParams({ from, reason: 'expired' })}`;

test.each([
    ['its own 401', 401, false],
    ['a 401, after the list got one', 401, true],
    ['a success, after the list got a 401', undefined, true],
])(
    'a save that ends with %s: after signing in, the form has what was typed',
    async (_, status, listFirst) => {
        const app = await openFromList();
        if (status !== undefined) {
            app.fake.failNext('PATCH', API, status);
        }
        const answer = await save(app);
        await findChangedRow();

        if (listFirst) {
            app.fake.failNext('GET', '/auth/products?limit=0', 401);
            returnToWindow();
            await screen.findByRole('heading', { level: 1, name: 'Sign in' });
            expect(app.url()).toBe(loginAddress(LIST));
        }
        await answer();

        await waitFor(() => expect(app.url()).toBe(loginAddress(FORM)));
        expect(await screen.findByText(/Your session expired/)).toBeVisible();
        await settle();
        expect(toasts()).toEqual([]);

        await signIn(app.user);
        await findForm();
        expect(app.url()).toBe(FORM);
        expect(formValues()).toEqual(typed);
        expect(link('Back to products')).toHaveAttribute('href', LIST);

        await app.user.click(saveButton());
        await findChangedRow();
        await waitFor(() => expect(toasts()).toEqual([UPDATED]));
        expect(app.url()).toBe(LIST);
    },
);

test('a save that is answered while the user signs in also keeps what was typed', async () => {
    const app = await openFromList();
    const answer = await save(app);
    await findChangedRow();
    app.fake.failNext('GET', '/auth/products?limit=0', 401);
    returnToWindow();
    const answerLogin = app.fake.hold('POST', '/auth/login');
    await signIn(app.user);
    await waitFor(() =>
        expect(app.requests('POST /auth/login')).toHaveLength(1),
    );
    expect(app.url()).toBe(loginAddress(LIST));

    await answer();
    await waitFor(() => expect(app.url()).toBe(loginAddress(FORM)));
    await act(async () => answerLogin());

    await findForm();
    expect(app.url()).toBe(FORM);
    expect(formValues()).toEqual(typed);
    expect(link('Back to products')).toHaveAttribute('href', LIST);
    expect(toasts()).toEqual([]);
});

test('a save between a 401 and the login page also keeps what was typed', async () => {
    const app = await openFromList();
    await fillForm(app.user, change);

    act(() => {
        reportUnauthorized('first');
        saveButton().click();
    });

    await signIn(app.user);
    await findForm();
    expect(app.url()).toBe(FORM);
    expect(formValues()).toEqual(typed);
    expect(app.requests('PATCH')).toEqual([]);
    expect(toasts()).toEqual([]);
});

test.each([401, 500, undefined])(
    'signing out during a save that ends with %s keeps nothing',
    async (status) => {
        const app = await openFromList();
        if (status !== undefined) {
            app.fake.failNext('PATCH', API, status);
        }
        const answer = await save(app);
        await findChangedRow();
        await app.user.click(button('Sign out'));
        await screen.findByRole('heading', { level: 1, name: 'Sign in' });

        await answer();
        await settle();

        expect(app.url()).toBe('/login');
        expect(app.router.state.location.state).toBeNull();
        expect(screen.queryByText(/Your session expired/)).toBeNull();
        expect(toasts()).toEqual([]);
    },
);
