import { act, screen, waitFor, within } from '@testing-library/react';
import type { RouteObject } from 'react-router';
import { beforeAll, expect, onTestFinished, test } from 'vitest';
import { paths } from '@/config/paths';
import type { Product } from '@/features/products/model/product';
import { recordChange } from '@/features/products/stores/local-changes-store';
import { createFakeDummyJson } from '@/testing/fake-dummyjson';
import { productsWithFacts } from '@/testing/fixtures/products-with-facts';
import products from '@/testing/fixtures/products.json';
import {
    fillForm,
    listedTitles,
    openApp,
    settle,
    signIn,
    toasts,
    watchFor,
} from '@/testing/open-app';
import { preloadRoutes } from '@/testing/preload-routes';
import { routes } from '../router';

// Page 2 of the groceries, by price: 27 products, from Tissue Paper Box (2.49) to Honey Jar (6.99). Eggs cost 2.99.
const LIST = '/?category=groceries&sortBy=price&page=2';
const LIST_COUNT = 'Showing 11–20 of 27 products';
const eggs = products.find(({ title }) => title === 'Eggs')!;
const PAGE = `/products/${eggs.id}`;
const API = `/auth/products/${eggs.id}`;
const bananaBread: Product = {
    ...eggs,
    id: -1,
    title: 'Banana Bread',
    price: 0.1,
};

const NOT_FOUND = 'Product not found';
const DELETED =
    'Product deleted: Eggs stays out of the list until you refresh the page.';
const NOT_DELETED = 'Product not deleted: Eggs was put back. Please try again.';

beforeAll(() => preloadRoutes(routes), 30_000);

const findPage = (name: string) =>
    screen.findByRole('heading', { level: 1, name });
const link = (name: string) => screen.getByRole('link', { name });
const button = (name: string) => screen.getByRole('button', { name });
const tabSays = (title: string) =>
    waitFor(() => expect(document.title).toBe(`${title} · Product Catalog`));

/** The values under "Details", from top to bottom. */
const facts = () =>
    within(screen.getByLabelText('Details'))
        .getAllByRole('definition')
        .map((value) => value.textContent);
const FACTS = [
    '4.19 / 5',
    '8 left',
    'Ships in 2 weeks',
    '3 year warranty',
    '90 days return policy',
];

type App = ReturnType<typeof openApp>;
const fakeWithFacts = () => createFakeDummyJson(productsWithFacts);
const open = (entries: string | string[], fake = fakeWithFacts()) =>
    openApp(entries, fake);

/** Opens the list and presses the title of Eggs. */
async function openFromList() {
    const app = open(['/products/1', LIST]);
    await screen.findByText(LIST_COUNT);
    await app.user.click(link('Eggs'));
    await findPage('Eggs');
    return app;
}

/** Goes on to the form and saves a change, with a request that stays open until the returned function is called. */
async function editFromHere(app: App) {
    await app.user.click(link('Edit product'));
    await screen.findByRole('button', { name: 'Save changes' });
    await fillForm(app.user, { title: 'Duck Eggs', price: 3.1 });
    const release = app.fake.hold('PATCH', API);
    await app.user.click(button('Save changes'));
    await screen.findByRole('link', { name: 'Duck Eggs' });
    return () => act(async () => release());
}

async function askToDelete({ user }: App, title = 'Eggs') {
    await user.click(button('Delete'));
    const dialog = await screen.findByRole('alertdialog', {
        name: `Delete ${title}?`,
    });
    return within(dialog).getByRole('button', { name: 'Delete' });
}

const expectBlocked = (blocked: boolean) => {
    for (const control of [button('Delete'), link('Edit product')]) {
        if (blocked) {
            expect(control).toHaveAttribute('aria-disabled', 'true');
        } else {
            expect(control).not.toHaveAttribute('aria-disabled');
        }
    }
};

function findRoute(
    path: string,
    among: RouteObject[],
): RouteObject | undefined {
    for (const route of among) {
        const found =
            route.path === path ? route : findRoute(path, route.children ?? []);
        if (found) {
            return found;
        }
    }
}

/** Keeps the list's code loading until the returned function is called. Call it before the app opens. */
function holdListCode() {
    const route = findRoute(paths.products, routes);
    const load = route?.lazy;
    if (!route || typeof load !== 'function') {
        throw new Error('The list has no lazy page.');
    }
    let release = () => {};
    const released = new Promise<void>((resolve) => {
        release = resolve;
    });
    route.lazy = async () => {
        await released;
        return load();
    };
    onTestFinished(() => {
        route.lazy = load;
    });
    return () => act(async () => release());
}

test('a title in the filtered list opens the product, and the back link leads to that list', async () => {
    const app = await openFromList();

    expect(app.url()).toBe(PAGE);
    await tabSays('Eggs');
    expect(screen.getByText('$2.99')).toBeVisible();
    expect(await screen.findByText('Groceries')).toBeVisible();
    expect(facts()).toEqual(FACTS);
    expect(screen.queryByText('Edited')).toBeNull();
    expectBlocked(false);

    await app.user.click(link('Back to products'));
    await screen.findByText(LIST_COUNT);
    expect(app.url()).toBe(LIST);
});

test('a product opened by its address leads back to the plain list', async () => {
    open(PAGE);
    await findPage('Eggs');
    expect(link('Back to products')).toHaveAttribute('href', '/');
});

test('an edited product shows its new values at once, and its facts from DummyJSON', async () => {
    const app = open('/nope');
    const release = app.fake.hold('GET', API);
    act(() =>
        recordChange(eggs.id, {
            kind: 'edited',
            product: { ...eggs, title: 'Duck Eggs', price: 3.1 },
        }),
    );
    await act(() => app.router.navigate(PAGE));

    await findPage('Duck Eggs');
    await tabSays('Duck Eggs');
    expect(screen.getByText('Edited')).toBeVisible();
    expect(screen.getByText('$3.10')).toBeVisible();
    expect(screen.getByText('Loading details…')).toBeVisible();

    await act(async () => release());

    await waitFor(() => expect(facts()).toEqual(FACTS));
    expect(await findPage('Duck Eggs')).toBeVisible();
});

test('facts that did not load can be loaded again', async () => {
    const app = open('/nope');
    app.fake.failNext('GET', API, 400);
    act(() => recordChange(eggs.id, { kind: 'edited', product: eggs }));
    await act(() => app.router.navigate(PAGE));
    expect(
        await screen.findByText('Could not load the details.'),
    ).toBeVisible();

    await app.user.click(button('Try again'));

    await waitFor(() => expect(facts()).toEqual(FACTS));
});

test('another product starts with its first image', async () => {
    // Already loaded, so no loading state in between starts the gallery again.
    const app = open('/products/7');
    await findPage('Chanel Coco Noir Eau De');
    await act(() => app.router.navigate('/products/6'));
    await findPage('Calvin Klein CK One');
    await app.user.click(button('Show image 2'));
    expect(button('Show image 2')).toHaveAttribute('aria-pressed', 'true');

    await act(() => app.router.navigate('/products/7'));

    await findPage('Chanel Coco Noir Eau De');
    expect(button('Show image 1')).toHaveAttribute('aria-pressed', 'true');
});

test('the form opened from here leads to the filtered list, and Back shows the new values', async () => {
    const app = await openFromList();
    await app.user.click(link('Edit product'));
    await screen.findByRole('button', { name: 'Save changes' });
    for (const name of ['Back to products', 'Cancel']) {
        expect(link(name)).toHaveAttribute('href', LIST);
    }
    await app.goBack();
    await findPage('Eggs');

    const answer = await editFromHere(app);
    expect(app.url()).toBe(LIST);
    await answer();
    await waitFor(() => expect(toasts()).toHaveLength(1));

    await app.goBack();
    await findPage('Duck Eggs');
    expect(app.url()).toBe(PAGE);
    await tabSays('Duck Eggs');
    expect(screen.getByText('Edited')).toBeVisible();
    expect(screen.getByText('$3.10')).toBeVisible();
    expect(facts()).toEqual(FACTS);
    expectBlocked(false);
    expect(link('Back to products')).toHaveAttribute('href', LIST);
});

test('an edit that fails while this page is open brings the old values back', async () => {
    const app = await openFromList();
    app.fake.failNext('PATCH', API, 500);
    const answer = await editFromHere(app);
    await app.goBack();
    await findPage('Duck Eggs');
    expect(screen.getByText('Edited')).toBeVisible();
    expectBlocked(true);

    await answer();

    await findPage('Eggs');
    await tabSays('Eggs');
    expect(screen.getByText('$2.99')).toBeVisible();
    expect(screen.queryByText('Edited')).toBeNull();
    expect(facts()).toEqual(FACTS);
    expectBlocked(false);
    await waitFor(() =>
        expect(toasts()).toEqual([
            'Product not updated: The changes to Eggs were undone. "Try again" opens the form with what you typed.',
        ]),
    );
});

test('a created product is marked as new, with a note and without a request', async () => {
    const app = open('/nope');
    act(() => recordChange(-1, { kind: 'created', product: bananaBread }));
    await act(() => app.router.navigate('/products/-1'));

    await findPage('Banana Bread');
    await tabSays('Banana Bread');
    expect(screen.getByText('New')).toBeVisible();
    expect(
        screen.getByText(
            'This product exists only in this tab. Refreshing the page or signing out removes it.',
        ),
    ).toBeVisible();
    expect(screen.queryByText('Details')).toBeNull();
    await settle();
    expect(app.requests('GET /auth/products/-1')).toEqual([]);
});

// -1 is a created product after a refresh. The last one was deleted in this session.
test.each(['abc', '1.5', '-1', String(eggs.id)])(
    'the id %s is not found, without a request for it',
    async (id) => {
        const app = open('/nope');
        act(() => recordChange(eggs.id, { kind: 'deleted' }));
        await act(() =>
            app.router.navigate(`/products/${id}`, { state: { from: LIST } }),
        );

        expect(await screen.findByText(NOT_FOUND)).toBeVisible();
        expect(await findPage('Product details')).toBeVisible();
        await tabSays('Product details');
        for (const name of ['Back to products', 'Go to products']) {
            expect(link(name)).toHaveAttribute('href', LIST);
        }
        await settle();
        expect(new Set(app.fake.requests)).toEqual(
            new Set(['GET /auth/products/categories']),
        );
    },
);

test('while the product loads, and when that fails, the page says "Product details"', async () => {
    const fake = fakeWithFacts();
    const release = fake.hold('GET', API);
    fake.failNext('GET', API, 400);
    const { user } = open(PAGE, fake);

    expect(await screen.findByText('Loading product…')).toBeVisible();
    expect(await findPage('Product details')).toBeVisible();
    await tabSays('Product details');

    await act(async () => release());
    expect(await screen.findByRole('alert')).toHaveTextContent(
        'Could not load the product',
    );
    expect(await findPage('Product details')).toBeVisible();

    await user.click(button('Try again'));
    expect(await findPage('Eggs')).toBeVisible();
    expect(facts()).toEqual(FACTS);
    expect(screen.queryByRole('alert')).toBeNull();
});

test('a session that expires while the product loads leads back here after signing in', async () => {
    const fake = fakeWithFacts();
    fake.failNext('GET', API, 401);
    const app = open(PAGE, fake);
    await findPage('Sign in');
    expect(app.url()).toBe(
        `/login?${new URLSearchParams({ from: PAGE, reason: 'expired' })}`,
    );

    await signIn(app.user);

    await findPage('Eggs');
    expect(app.url()).toBe(PAGE);
});

test('a confirmed delete opens the list in the place of this page, before the answer', async () => {
    const app = await openFromList();
    const wasNotFound = watchFor(NOT_FOUND);
    const release = app.fake.hold('DELETE', API);

    await app.user.click(await askToDelete(app));

    await screen.findByText('Showing 11–20 of 26 products');
    expect(app.url()).toBe(LIST);
    expect(listedTitles()).not.toContain('Eggs');
    expect(wasNotFound()).toBe(false);
    expect(toasts()).toEqual([]);

    await act(async () => release());
    await waitFor(() => expect(toasts()).toEqual([DELETED]));
    expect(app.requests('DELETE')).toEqual([`DELETE ${API}`]);

    await app.goBack();
    expect(app.url()).toBe(LIST);
    await app.goBack();
    expect(app.url()).toBe('/products/1');
});

test('a failed delete puts the product back in the list', async () => {
    const app = await openFromList();
    app.fake.failNext('DELETE', API, 500);
    const release = app.fake.hold('DELETE', API);
    await app.user.click(await askToDelete(app));
    await screen.findByText('Showing 11–20 of 26 products');

    await act(async () => release());

    await screen.findByText(LIST_COUNT);
    expect(listedTitles()).toContain('Eggs');
    await waitFor(() => expect(toasts()).toEqual([NOT_DELETED]));
});

test.each(['{Enter}', '{Escape}'])(
    'leaving the dialog with %s deletes nothing and returns focus to "Delete"',
    async (key) => {
        const app = await openFromList();
        await askToDelete(app);
        await waitFor(() => expect(button('Cancel')).toHaveFocus());

        await app.user.keyboard(key);

        await waitFor(() => expect(button('Delete')).toHaveFocus());
        expect(app.url()).toBe(PAGE);
        await settle();
        expect(app.requests('DELETE')).toEqual([]);
    },
);

test('deleting a created product sends no request', async () => {
    const app = open('/nope');
    act(() => recordChange(-1, { kind: 'created', product: bananaBread }));
    await act(() =>
        app.router.navigate('/products/-1', { state: { from: LIST } }),
    );
    await findPage('Banana Bread');
    const wasNotFound = watchFor(NOT_FOUND);

    await app.user.click(await askToDelete(app, 'Banana Bread'));

    await screen.findByText(LIST_COUNT);
    expect(app.url()).toBe(LIST);
    await waitFor(() =>
        expect(toasts()).toEqual([
            'Product deleted: Banana Bread is gone for good.',
        ]),
    );
    expect(wasNotFound()).toBe(false);
    expect(app.requests('DELETE')).toEqual([]);
});

test.each([
    ['succeeds', undefined, DELETED],
    ['fails', 500, NOT_DELETED],
])(
    'while the code of the list loads, the product stays, also when the delete %s',
    async (_, status, toast) => {
        const releaseList = holdListCode();
        const app = open(PAGE);
        await findPage('Eggs');
        if (status !== undefined) {
            app.fake.failNext('DELETE', API, status);
        }
        const releaseAnswer = app.fake.hold('DELETE', API);
        const wasNotFound = watchFor(NOT_FOUND);

        const expectProduct = async () => {
            await settle();
            expect(await findPage('Eggs')).toBeVisible();
            expect(document.title).toBe('Eggs · Product Catalog');
            expect(facts()).toEqual(FACTS);
            expectBlocked(true);
        };
        await app.user.click(await askToDelete(app));
        await expectProduct();
        await app.user.click(button('Delete'));
        await settle();
        expect(screen.queryByRole('alertdialog')).toBeNull();

        await act(async () => releaseAnswer());
        await waitFor(() => expect(toasts()).toEqual([toast]));
        await expectProduct();

        await releaseList();
        await screen.findByRole('heading', { level: 1, name: 'Products' });
        expect(app.url()).toBe('/');
        expect(wasNotFound()).toBe(false);
        expect(app.requests('DELETE')).toEqual([`DELETE ${API}`]);
    },
);

test('an older visit to the deleted product says that it is not found', async () => {
    const app = open([PAGE, LIST]);
    await screen.findByText(LIST_COUNT);
    await app.user.click(link('Eggs'));
    await findPage('Eggs');
    await app.user.click(await askToDelete(app));
    await screen.findByText('Showing 11–20 of 26 products');

    await app.goBack();
    await app.goBack();

    expect(app.url()).toBe(PAGE);
    expect(await screen.findByText(NOT_FOUND)).toBeVisible();
    expect(await findPage('Product details')).toBeVisible();
});
