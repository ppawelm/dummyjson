import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import type { Product } from '@/features/products/model/product';
import { resetLocalChanges } from '@/features/products/stores/local-changes-store';
import { setAccessToken } from '@/lib/auth';
import {
    createFakeDummyJson,
    type FakeDummyJson,
} from '@/testing/fake-dummyjson';
import products from '@/testing/fixtures/products.json';
import { preloadRoutes } from '@/testing/preload-routes';
import { renderApp } from '@/testing/render-app';
import { routes } from '../router';

const CHEAP_GROCERIES = '/?category=groceries&maxPrice=5&sortBy=price';
const NO_MATCH = 'No products match';

let fake: FakeDummyJson;

beforeAll(() => preloadRoutes(routes), 30_000);

beforeEach(() => {
    useFakeApi();
    setAccessToken('t');
    resetLocalChanges();
    // jsdom has no `scrollIntoView`. It stays after the test, because a confirmed delete calls it from a timer.
    Element.prototype.scrollIntoView = vi.fn();
    // Otherwise the router remembers the scroll positions of the test before.
    sessionStorage.setItem('react-router-scroll-positions', '{}');
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    setAccessToken(null);
    resetLocalChanges();
});

function useFakeApi(catalog?: Product[]) {
    fake = createFakeDummyJson(catalog);
    vi.stubGlobal('fetch', fake.fetch);
}

function open(entries: string | string[]) {
    const router = renderApp(entries);
    return {
        user: userEvent.setup(),
        url: () =>
            router.state.location.pathname + router.state.location.search,
        goBack: () => act(() => router.navigate(-1)),
    };
}

/** Waits for the line above the list, such as "Showing 1–10 of 194 products". */
const findCount = (text: string) => screen.findByText(text);

/** The product titles on screen, from top to bottom. */
const titles = () =>
    within(screen.getByRole('table', { name: 'Products' }))
        .getAllByRole('row')
        .map((row) => within(row).queryAllByRole('link')[0]?.textContent)
        .filter((title) => title !== undefined);

const button = (name: string) => screen.getByRole('button', { name });

/** Waits for a toast. By its heading, because an error's text is also in a live region. */
const findToast = (title: string) =>
    screen.findByRole('heading', { name: title, hidden: true });

const requests = (start: string) =>
    fake.requests.filter((request) => request.startsWith(start));

async function confirmDelete(
    user: ReturnType<typeof userEvent.setup>,
    title: string,
) {
    await user.click(button(`Delete ${title}`));
    const dialog = await screen.findByRole('alertdialog', {
        name: `Delete ${title}?`,
    });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
}

/** Holds the requests that start with `start`, such as "DELETE", until the returned function is called. */
function hold(start: string) {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
        release = resolve;
    });
    vi.stubGlobal('fetch', (async (input, init) => {
        const { pathname, search } = new URL(String(input));
        const request = `${init?.method ?? 'GET'} ${pathname}${search}`;
        if (request.startsWith(start)) {
            await gate;
        }
        return fake.fetch(input, init);
    }) satisfies typeof fetch);
    return () => act(async () => release());
}

/** Records if `text` is added to the page, also when it's gone again before the test could look. */
function watchFor(text: string) {
    let seen = false;
    const look = (records: MutationRecord[]) => {
        seen ||= records.some(({ addedNodes }) =>
            [...addedNodes].some((node) => node.textContent?.includes(text)),
        );
    };
    const observer = new MutationObserver(look);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
        look(observer.takeRecords());
        observer.disconnect();
        return seen;
    };
}

/** jsdom has no layout, so this only pretends. The returned mock records where the app scrolls to. */
function pretendScrolledTo(y: number) {
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(y);
    return vi.spyOn(window, 'scrollTo').mockReset();
}

test('the notice, the title and New product are there', async () => {
    open('/');

    expect(
        await screen.findByRole('heading', { level: 1, name: 'Products' }),
    ).toBeVisible();
    expect(
        screen.getByText(
            'DummyJSON only simulates changes. What you create, edit or delete stays in this tab until you refresh the page or sign out.',
        ),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'New product' })).toHaveAttribute(
        'href',
        '/products/new',
    );
});

test('the URL restores the view', async () => {
    open(CHEAP_GROCERIES);

    await findCount('Showing 1–10 of 17 products');
    expect(titles()[0]).toBe('Lemon');
    await screen.findByRole('option', { name: 'Groceries' });
    expect(screen.getByLabelText('Title')).toHaveValue('');
    expect(screen.getByLabelText('Category')).toHaveValue('groceries');
    expect(screen.getByLabelText('Minimum')).toHaveValue('');
    expect(screen.getByLabelText('Maximum')).toHaveValue('5');
    expect(screen.getByLabelText('Sort by')).toHaveValue('price-asc');
    expect(screen.getByLabelText('Rows per page')).toHaveValue('10');
    expect(screen.getByRole('columnheader', { name: 'Price' })).toHaveAttribute(
        'aria-sort',
        'ascending',
    );
});

// The integration test that the assignment requires: with a filter active, a product is edited so it no longer matches.
// It leaves the filtered list, and after a refetch it's still gone and the list is correct.
// It goes the way a user does: "Edit" in the list, a new price in the form, and "Save changes".
test('required by the assignment: an edited product that no longer matches leaves the list, also after a refetch', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const server: Product[] = [...products];
    const replaceOnServer = (title: string, change: Partial<Product>) => {
        const index = server.findIndex((product) => product.title === title);
        server[index] = { ...server[index], ...change };
    };
    useFakeApi(server);
    const { user, url } = open(CHEAP_GROCERIES);
    await findCount('Showing 1–10 of 17 products');
    expect(titles().slice(0, 4)).toEqual([
        'Lemon',
        'Green Chili Pepper',
        'Water',
        'Green Bell Pepper',
    ]);

    await user.click(screen.getByRole('link', { name: 'Edit Lemon' }));
    const price = await screen.findByRole('textbox', { name: 'Price ($)' });
    expect(price).toHaveValue('0.79');
    await user.clear(price);
    await user.type(price, '50');
    await user.click(button('Save changes'));

    // The other 16 stay, in the same order. The first page has the 10 cheapest.
    const rest = [
        'Green Chili Pepper',
        'Water',
        'Green Bell Pepper',
        'Cucumber',
        'Apple',
        'Red Onions',
        'Soft Drinks',
        'Potatoes',
        'Kiwi',
        'Tissue Paper Box',
    ];
    await findCount('Showing 1–10 of 16 products');
    expect(url()).toBe(CHEAP_GROCERIES);
    expect(titles()).toEqual(rest);
    expect(await findToast('Product updated')).toBeInTheDocument();
    expect(requests('PATCH')).toEqual(['PATCH /auth/products/31']);

    // The response is fresh for 10 seconds. After that, returning to the window loads the list again. DummyJSON still
    // has Lemon at its old price. The new name for Water shows when the second response is on screen.
    const listRequests = () => requests('GET /auth/products?');
    expect(listRequests()).toEqual(['GET /auth/products?limit=0']);
    replaceOnServer('Water', { title: 'Sparkling Water' });
    vi.setSystemTime(Date.now() + 11_000);
    act(() => void window.dispatchEvent(new Event('visibilitychange')));

    await screen.findByRole('link', { name: 'Sparkling Water' });
    expect(listRequests()).toEqual([
        'GET /auth/products?limit=0',
        'GET /auth/products?limit=0',
    ]);
    expect(titles()).toEqual(
        rest.map((title) => (title === 'Water' ? 'Sparkling Water' : title)),
    );
    expect(screen.getByText('Showing 1–10 of 16 products')).toBeInTheDocument();
});

test('deleting removes the row, updates the count and shows a toast', async () => {
    const release = hold('DELETE');
    const { user } = open('/');
    await findCount('Showing 1–10 of 194 products');

    await confirmDelete(user, 'Red Lipstick');

    // The row is gone before DummyJSON has answered.
    const count = await findCount('Showing 1–10 of 193 products');
    expect(titles()).not.toContain('Red Lipstick');
    expect(titles()).toHaveLength(10);
    await waitFor(() => expect(count).toHaveFocus());
    expect(screen.queryByText('Product deleted')).toBeNull();

    await release();
    expect(await findToast('Product deleted')).toBeInTheDocument();
    expect(requests('DELETE')).toEqual(['DELETE /auth/products/4']);
});

test('a failed delete brings the row back', async () => {
    const release = hold('DELETE');
    fake.failNext('DELETE', '/auth/products/4', 500);
    const { user } = open('/');
    await findCount('Showing 1–10 of 194 products');
    const before = titles();

    await confirmDelete(user, 'Red Lipstick');
    await findCount('Showing 1–10 of 193 products');
    expect(titles()).not.toContain('Red Lipstick');

    await release();
    expect(await findToast('Product not deleted')).toBeInTheDocument();
    await findCount('Showing 1–10 of 194 products');
    expect(titles()).toEqual(before);
});

test('Cancel keeps the product', async () => {
    const { user } = open('/');
    await findCount('Showing 1–10 of 194 products');

    await user.click(button('Delete Red Lipstick'));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(button('Delete Red Lipstick')).toHaveFocus());
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(titles()).toContain('Red Lipstick');
    expect(requests('DELETE')).toEqual([]);
});

test('deleting the only product on the last page shows the new last page', async () => {
    useFakeApi(products.slice(0, 11));
    const { user, url } = open('/?page=2');
    await findCount('Showing 11–11 of 11 products');
    const sawNoMatch = watchFor(NO_MATCH);

    await confirmDelete(user, 'Annibale Colombo Bed');

    await findCount('Showing 10 of 10 products');
    await waitFor(() => expect(url()).toBe('/'));
    expect(titles()).toHaveLength(10);
    expect(sawNoMatch()).toBe(false);
});

test('page 99 shows the last page and corrects the URL', async () => {
    const scrollTo = pretendScrolledTo(400);
    const { url, goBack } = open(['/products/new', '/?page=99']);
    const sawNoMatch = watchFor(NO_MATCH);

    await findCount('Showing 191–194 of 194 products');
    expect(url()).toBe('/?page=20');
    expect(titles()).toEqual(products.slice(190).map(({ title }) => title));
    expect(button('Page 20')).toHaveAttribute('aria-current', 'page');
    expect(sawNoMatch()).toBe(false);
    expect(requests('GET /auth/products?')).toEqual([
        'GET /auth/products?limit=10&skip=980',
        'GET /auth/products?limit=10&skip=190',
    ]);
    // Once, when the page opened, and not again for the correction.
    expect(scrollTo.mock.calls).toEqual([[0, 0]]);

    // Without a history step of its own, so Back doesn't return to page 99.
    await goBack();
    expect(url()).toBe('/products/new');
});

test('Back returns to the previous page of the list', async () => {
    const { user, url, goBack } = open('/');
    await findCount('Showing 1–10 of 194 products');
    const firstPage = titles();

    await user.click(button('Next'));
    await findCount('Showing 11–20 of 194 products');
    expect(url()).toBe('/?page=2');
    expect(titles()).not.toEqual(firstPage);

    await goBack();
    await findCount('Showing 1–10 of 194 products');
    expect(url()).toBe('/');
    expect(titles()).toEqual(firstPage);
});

test.each([
    ['a product', () => screen.getByRole('link', { name: 'Red Lipstick' })],
    [
        'the edit page',
        () => screen.getByRole('link', { name: 'Edit Red Lipstick' }),
    ],
])(
    '%s opens at the top, and Back keeps the place in the list',
    async (_, link) => {
        const { user, goBack } = open('/');
        await findCount('Showing 1–10 of 194 products');

        const scrollTo = pretendScrolledTo(1602);
        await user.click(link());
        await waitFor(() => expect(screen.queryByRole('search')).toBeNull());
        expect(scrollTo.mock.calls).toEqual([[0, 0]]);

        scrollTo.mockClear();
        await goBack();
        await findCount('Showing 1–10 of 194 products');
        expect(scrollTo.mock.calls).toEqual([[0, 1602]]);
    },
);

test('changing the view does not move the page', async () => {
    const { user, url } = open('/?page=20');
    await findCount('Showing 191–194 of 194 products');
    const scrollTo = pretendScrolledTo(400);

    await user.click(button('Previous'));
    await waitFor(() => expect(url()).toBe('/?page=19'));
    expect(button('Previous')).toHaveFocus();
    await user.selectOptions(screen.getByLabelText('Sort by'), 'price-asc');
    await waitFor(() => expect(url()).toBe('/?sortBy=price'));
    await user.selectOptions(screen.getByLabelText('Rows per page'), '20');
    await waitFor(() => expect(url()).toBe('/?sortBy=price&pageSize=20'));
    await user.type(screen.getByLabelText('Title'), 'red');
    await waitFor(() => expect(url()).toBe('/?q=red&sortBy=price&pageSize=20'));

    expect(scrollTo).not.toHaveBeenCalled();
});

test('a second Next while a page loads goes on from the page in the URL', async () => {
    const release = hold('GET /auth/products?limit=10&skip=10');
    const { user, url } = open('/');
    await findCount('Showing 1–10 of 194 products');

    await user.click(button('Next'));
    await findCount('Loading products…');
    expect(url()).toBe('/?page=2');
    await user.click(button('Next'));

    await findCount('Showing 21–30 of 194 products');
    expect(url()).toBe('/?page=3');
    await release();
    expect(
        screen.getByText('Showing 21–30 of 194 products'),
    ).toBeInTheDocument();
});

test('the fields, the headings and the page size change the list and the URL', async () => {
    const { user, url } = open('/?page=3');
    await findCount('Showing 21–30 of 194 products');
    await screen.findByRole('option', { name: 'Groceries' });

    // Choosing a category also applies what was typed, so there is no typing pause to wait for.
    await user.type(screen.getByLabelText('Title'), 'e');
    await user.selectOptions(screen.getByLabelText('Category'), 'Groceries');
    const matches = products.filter(
        ({ title, category }) =>
            category === 'groceries' && title.toLowerCase().includes('e'),
    ).length;
    await findCount(`Showing 1–10 of ${matches} products`);
    expect(url()).toBe('/?q=e&category=groceries');

    await user.selectOptions(screen.getByLabelText('Sort by'), 'title-asc');
    // Apple is first in the default order too, so the heading says when the sorting has arrived.
    await waitFor(() =>
        expect(
            screen.getByRole('columnheader', { name: 'Title' }),
        ).toHaveAttribute('aria-sort', 'ascending'),
    );
    expect(titles()[0]).toBe('Apple');
    await user.click(
        within(screen.getByRole('columnheader', { name: 'Title' })).getByRole(
            'button',
        ),
    );
    await waitFor(() => expect(titles()[0]).toBe('Water'));
    expect(screen.getByLabelText('Sort by')).toHaveValue('title-desc');

    await user.selectOptions(screen.getByLabelText('Rows per page'), '50');
    await findCount(`Showing ${matches} of ${matches} products`);
    expect(url()).toBe(
        '/?q=e&category=groceries&sortBy=title&order=desc&pageSize=50',
    );

    // The bar has one button for phones and one for larger screens. CSS hides one of them, and jsdom has no CSS.
    const filterBar = within(screen.getByRole('search'));
    await user.click(
        filterBar.getAllByRole('button', { name: 'Clear filters' })[0],
    );
    await findCount('Showing 1–50 of 194 products');
    expect(url()).toBe('/?sortBy=title&order=desc&pageSize=50');
    expect(screen.getByLabelText('Title')).toHaveValue('');
});

test('"Clear filters" in the empty message shows the products again', async () => {
    const { user, url } = open('/?q=zzz');
    await screen.findByText(NO_MATCH);
    const table = within(screen.getByRole('table', { name: 'Products' }));
    expect(screen.getByText('No products')).toBeInTheDocument();

    await user.click(table.getByRole('button', { name: 'Clear filters' }));

    expect(await findCount('Showing 1–10 of 194 products')).toHaveFocus();
    expect(url()).toBe('/');
});

test('a wrong price range says so and keeps the list', async () => {
    const { user, url } = open('/');
    await findCount('Showing 1–10 of 194 products');

    await user.type(screen.getByLabelText('Minimum'), '10');
    await user.type(screen.getByLabelText('Maximum'), '5');
    await user.selectOptions(screen.getByLabelText('Sort by'), 'price-asc');

    expect(
        await screen.findByText(
            "The minimum can't be higher than the maximum.",
        ),
    ).toBeVisible();
    await waitFor(() => expect(url()).toBe('/?sortBy=price'));
    await findCount('Showing 1–10 of 194 products');
});

test('if the products fail, "Try again" loads them', async () => {
    for (let i = 0; i < 3; i++) {
        fake.failNext('GET', '/auth/products?', 503);
    }
    const { user } = open('/');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not load the products');

    await user.click(within(alert).getByRole('button', { name: 'Try again' }));

    await findCount('Showing 1–10 of 194 products');
    expect(screen.queryByRole('alert')).toBeNull();
});

test('if the categories fail, the list still works, and "Try again" loads them', async () => {
    for (let i = 0; i < 3; i++) {
        fake.failNext('GET', '/auth/products/categories', 503);
    }
    const { user } = open('/?category=mens-shirts');
    await screen.findByText('Could not load the categories.');
    const shirts = products.filter(
        ({ category }) => category === 'mens-shirts',
    ).length;
    await findCount(`Showing ${shirts} of ${shirts} products`);
    const table = within(screen.getByRole('table', { name: 'Products' }));
    // Without the names, the slug stands in.
    expect(table.getAllByText('mens-shirts')).toHaveLength(shirts);

    await user.click(button('Try again'));

    expect(
        await screen.findByRole('option', { name: 'Mens Shirts' }),
    ).toBeInTheDocument();
    expect(table.getAllByText('Mens Shirts')).toHaveLength(shirts);
    expect(screen.queryByText('Could not load the categories.')).toBeNull();
    expect(screen.getByLabelText('Category')).toHaveValue('mens-shirts');
    expect(requests('GET /auth/products/categories')).toHaveLength(4);
});
