import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import type { ProductValues } from '@/features/products/model/product';
import { createFakeDummyJson } from '@/testing/fake-dummyjson';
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

// Page 2 of the groceries, by price: 27 products, from Tissue Paper Box (2.49) to Honey Jar (6.99).
const LIST = '/?category=groceries&sortBy=price&page=2';
const LIST_COUNT = 'Showing 11–20 of 27 products';
const COUNT_AFTER_CREATE = 'Showing 11–20 of 28 products';
const FORM = '/products/new';
const ADD = '/auth/products/add';
const FULL_LIST = 'GET /auth/products?limit=0';

const bananaBread: ProductValues = {
    title: 'Banana Bread',
    price: 4.5,
    category: 'groceries',
    description: 'Soft and sweet.',
    images: ['https://example.com/bread.webp'],
};
const typed = { ...bananaBread, price: '4.5' };

const CREATED =
    'Product created: Banana Bread is saved for this session only. DummyJSON does not keep it.';
const NOT_CREATED =
    'Product not created: Banana Bread was not added. "Try again" opens the form with what you typed.';

beforeAll(() => preloadRoutes(routes), 30_000);

const findForm = () =>
    screen.findByRole('heading', { level: 1, name: 'New product' });
const link = (name: string) => screen.getByRole('link', { name });
const createButton = () =>
    screen.getByRole('button', { name: /^(Create product|Creating…)$/ });

type App = ReturnType<typeof openApp>;

/** Opens the list, presses "New product" and fills in the form. */
async function openFromList(fake = createFakeDummyJson()) {
    const app = openApp(['/products/1', LIST], fake);
    await screen.findByText(LIST_COUNT);
    await app.user.click(link('New product'));
    await findForm();
    await fillForm(app.user, bananaBread);
    return app;
}

/** Creates Banana Bread with a request that stays open until the returned function is called. */
async function create(app: App) {
    const release = app.fake.hold('POST', ADD);
    await app.user.click(createButton());
    await waitFor(() => expect(app.requests('POST')).toHaveLength(1));
    return () => act(async () => release());
}

test('a new product is in the list before the answer, and a toast confirms it', async () => {
    const app = await openFromList();
    const answer = await create(app);

    await screen.findByText(COUNT_AFTER_CREATE);
    expect(app.url()).toBe(LIST);
    expect(listedTitles()).toContain('Banana Bread');
    for (const control of [
        link('Edit Banana Bread'),
        screen.getByRole('button', { name: 'Delete Banana Bread' }),
    ]) {
        expect(control).toHaveAttribute('aria-disabled', 'true');
    }
    expect(toasts()).toEqual([]);

    await answer();

    await waitFor(() => expect(toasts()).toEqual([CREATED]));
    expect(link('Edit Banana Bread')).toHaveAttribute(
        'href',
        '/products/-1/edit',
    );
    expect(link('Edit Banana Bread')).not.toHaveAttribute('aria-disabled');
    expect(app.requests('POST')).toEqual([`POST ${ADD}`]);

    // The list took the place of the form, so Back doesn't open the form again.
    await app.goBack();
    expect(app.url()).toBe(LIST);
    await app.goBack();
    expect(app.url()).toBe('/products/1');
});

test('the full list loads once, when the form can be saved', async () => {
    const app = openApp(FORM);
    await findForm();
    await fillForm(app.user, { ...bananaBread, category: undefined });
    await settle();
    expect(app.requests(FULL_LIST)).toEqual([]);

    await fillForm(app.user, { category: bananaBread.category });
    await waitFor(() => expect(app.requests(FULL_LIST)).toHaveLength(1));

    await fillForm(app.user, { title: 'Carrot Cake' });
    await settle();
    expect(app.requests(FULL_LIST)).toHaveLength(1);
});

test('a form that opens with typed values loads the full list at once', async () => {
    const app = openApp('/products/1');
    await act(() =>
        app.router.navigate(FORM, {
            state: { from: LIST, values: bananaBread },
        }),
    );
    await findForm();
    await waitFor(() => expect(app.requests(FULL_LIST)).toHaveLength(1));
});

test('two presses send one request', async () => {
    const app = await openFromList();

    await app.user.dblClick(createButton());

    await waitFor(() => expect(toasts()).toEqual([CREATED]));
    await settle();
    expect(app.requests('POST')).toHaveLength(1);
    expect(toasts()).toEqual([CREATED]);
});

test('a create that fails restores the list, and "Try again" brings back what was typed', async () => {
    const app = await openFromList();
    app.fake.failNext('POST', ADD, 500);
    const answer = await create(app);
    await screen.findByText(COUNT_AFTER_CREATE);

    await answer();

    await screen.findByText(LIST_COUNT);
    expect(listedTitles()).not.toContain('Banana Bread');
    await waitFor(() => expect(toasts()).toEqual([NOT_CREATED]));

    await app.user.click(toastButton());
    await findForm();
    expect(app.url()).toBe(FORM);
    expect(formValues()).toEqual(typed);
    expect(link('Back to products')).toHaveAttribute('href', LIST);

    await app.user.click(createButton());
    await screen.findByText(COUNT_AFTER_CREATE);
    await waitFor(() => expect(toasts()).toEqual([CREATED]));
    expect(app.url()).toBe(LIST);
    expect(listedTitles()).toContain('Banana Bread');
    expect(app.requests('POST')).toHaveLength(2);
});

test('"Try again" starts a new form when another new product is being typed', async () => {
    const app = await openFromList();
    app.fake.failNext('POST', ADD, 500);
    const answer = await create(app);
    await screen.findByText(COUNT_AFTER_CREATE);
    await app.user.click(link('New product'));
    await findForm();
    await fillForm(app.user, { title: 'Something else' });

    await answer();
    await waitFor(() => expect(toasts()).toEqual([NOT_CREATED]));
    await app.user.click(toastButton());

    await waitFor(() => expect(formValues()).toEqual(typed));
    await app.user.click(createButton());
    await waitFor(() => expect(toasts()).toEqual([CREATED]));
});

test.each(['Back to products', 'Cancel'])(
    '%s leads to the list, and creates nothing',
    async (name) => {
        const app = await openFromList();
        await app.user.click(link(name));
        await screen.findByText(LIST_COUNT);
        expect(app.url()).toBe(LIST);
        expect(app.requests('POST')).toEqual([]);
    },
);

test('a form opened by its address leads to the plain list', async () => {
    const app = openApp(FORM);
    await findForm();
    expect(link('Back to products')).toHaveAttribute('href', '/');
    expect(link('Cancel')).toHaveAttribute('href', '/');
    await fillForm(app.user, bananaBread);

    await app.user.click(createButton());

    await screen.findByText('Showing 1–10 of 195 products');
    expect(app.url()).toBe('/');
});

test('if the categories fail, "Try again" loads them', async () => {
    const fake = createFakeDummyJson();
    fake.failNext('GET', '/auth/products/categories', 400);
    const { user } = openApp(FORM, fake);
    await screen.findByText('Could not load the categories.');

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
        await screen.findByRole('option', { name: 'Groceries' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Could not load the categories.')).toBeNull();
});

test.each([
    ['its own 401', 401, false],
    ['a 401, after the list got one', 401, true],
    ['a success, after the list got a 401', undefined, true],
])(
    'a create that ends with %s: after signing in, the form has what was typed',
    async (_, status, listFirst) => {
        const fake = createFakeDummyJson();
        // The form loads the full list in the background once it can be saved, and the list page waits for the same
        // request.
        const answerList = fake.hold('GET', '/auth/products?limit=0');
        const app = openApp('/products/1', fake);
        await act(() => app.router.navigate(FORM, { state: { from: LIST } }));
        await findForm();
        await fillForm(app.user, bananaBread);
        if (status !== undefined) {
            fake.failNext('POST', ADD, status);
        }
        const answer = await create(app);
        await screen.findByRole('heading', { level: 1, name: 'Products' });

        if (listFirst) {
            fake.failNext('GET', '/auth/products?limit=0', 401);
            await act(async () => answerList());
            await screen.findByRole('heading', { level: 1, name: 'Sign in' });
            expect(app.url()).toBe(
                `/login?${new URLSearchParams({ from: LIST, reason: 'expired' })}`,
            );
        }
        await answer();

        await waitFor(() =>
            expect(app.url()).toBe(
                '/login?from=%2Fproducts%2Fnew&reason=expired',
            ),
        );
        expect(await screen.findByText(/Your session expired/)).toBeVisible();
        await settle();
        expect(toasts()).toEqual([]);

        await signIn(app.user);
        await findForm();
        expect(app.url()).toBe(FORM);
        await within(
            screen.getByRole('combobox', { name: 'Category' }),
        ).findByRole('option', { name: 'Groceries' });
        expect(formValues()).toEqual(typed);
        expect(link('Back to products')).toHaveAttribute('href', LIST);
    },
);

test.each([401, 500, undefined])(
    'signing out during a create that ends with %s keeps nothing',
    async (status) => {
        const app = await openFromList();
        if (status !== undefined) {
            app.fake.failNext('POST', ADD, status);
        }
        const answer = await create(app);
        await screen.findByText(COUNT_AFTER_CREATE);
        await app.user.click(screen.getByRole('button', { name: 'Sign out' }));
        await screen.findByRole('heading', { level: 1, name: 'Sign in' });

        await answer();
        await settle();

        expect(app.url()).toBe('/login');
        expect(app.router.state.location.state).toBeNull();
        expect(screen.queryByText(/Your session expired/)).toBeNull();
        expect(toasts()).toEqual([]);
    },
);
