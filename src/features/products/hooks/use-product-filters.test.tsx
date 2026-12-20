import { act, renderHook } from '@testing-library/react';
import { createContext, use, type ReactNode } from 'react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { useProductFilters } from './use-product-filters';

const HookContext = createContext<ReactNode>(null);

function ProductsPage() {
    return use(HookContext);
}

/** Opens `/other` and then `/` + `search`. `/slow` loads until `finishLoading` is called, as a page's chunk does. */
async function open(search = '', { strict = false } = {}) {
    let finishLoading = () => {};
    const loaded = new Promise<void>((resolve) => {
        finishLoading = resolve;
    });
    const router = createMemoryRouter(
        [
            {
                // The real routes have a login check here, which makes every navigation asynchronous.
                middleware: [() => {}],
                HydrateFallback: () => null,
                children: [
                    { path: '/', Component: ProductsPage },
                    { path: '/other', element: null },
                    {
                        path: '/slow',
                        lazy: async () => {
                            await loaded;
                            return { element: null };
                        },
                    },
                ],
            },
        ],
        { initialEntries: ['/other', `/${search}`], initialIndex: 1 },
    );

    const steps: string[] = [];
    let lastKey = router.state.location.key;
    router.subscribe(({ location, historyAction }) => {
        if (location.key !== lastKey) {
            lastKey = location.key;
            steps.push(
                `${historyAction} ${location.pathname}${location.search}`,
            );
        }
    });

    const { result } = renderHook(() => useProductFilters(), {
        reactStrictMode: strict,
        wrapper: ({ children }) => (
            <HookContext value={children}>
                <RouterProvider router={router} />
            </HookContext>
        ),
    });
    await act(async () => {});

    return {
        result,
        router,
        /** Every change of the location so far, such as `PUSH /?page=2`. */
        steps,
        url: () =>
            router.state.location.pathname + router.state.location.search,
        go: (to: string | number) =>
            act(async () => {
                // Not awaited: `/slow` doesn't finish by itself.
                void (typeof to === 'number'
                    ? router.navigate(to)
                    : router.navigate(to));
            }),
        finishLoading: () => act(async () => finishLoading()),
    };
}

type Page = Awaited<ReturnType<typeof open>>;

const change = (
    { result }: Page,
    action: (state: Page['result']['current']) => void,
) => act(async () => action(result.current));
const type = (page: Page, search: string) =>
    change(page, (state) => state.changeFilters({ search }));
const wait = (ms: number) =>
    act(async () => {
        vi.advanceTimersByTime(ms);
    });

beforeEach(() => {
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
});

describe.each([{ strict: false }, { strict: true }])(
    'in StrictMode: $strict',
    (options) => {
        test('typing applies after 300 ms, without a history step', async () => {
            const page = await open('', options);
            await type(page, 're');
            await wait(200);
            await type(page, 'red');
            expect(page.result.current.values.search).toBe('red');
            await wait(299);
            expect(page.url()).toBe('/');
            await wait(1);
            expect(page.url()).toBe('/?q=red');
            expect(page.result.current.filters).toEqual({ q: 'red', page: 1 });
            expect(page.steps).toEqual(['REPLACE /?q=red']);

            await page.go(-1);
            expect(page.url()).toBe('/other');
        });

        test('a category chosen while typing applies both', async () => {
            const page = await open('', options);
            await type(page, 'red');
            await wait(100);
            await change(page, (state) =>
                state.changeFilters({ category: 'beauty' }),
            );
            expect(page.url()).toBe('/?q=red&category=beauty');
            await wait(300);
            expect(page.steps).toEqual(['PUSH /?q=red&category=beauty']);
            expect(page.result.current.values).toMatchObject({
                search: 'red',
                category: 'beauty',
            });
        });

        test('leaving cancels what was typed', async () => {
            const page = await open('', options);
            await type(page, 'red');
            await wait(100);
            await page.go('/other');
            await wait(300);
            expect(page.url()).toBe('/other');
            expect(page.steps).toEqual(['PUSH /other']);
        });

        test('Back puts the old values into the fields', async () => {
            const page = await open('', options);
            await change(page, (state) =>
                state.changeFilters({ category: 'beauty' }),
            );
            await change(page, (state) =>
                state.changeFilters({ category: 'groceries' }),
            );
            await page.go(-1);
            expect(page.result.current.values.category).toBe('beauty');
            await page.go(1);
            expect(page.result.current.values.category).toBe('groceries');
        });

        test('correctPage replaces the history entry', async () => {
            const page = await open('?q=a&page=99', options);
            await change(page, (state) => state.correctPage(3));
            expect(page.steps).toEqual(['REPLACE /?q=a&page=3']);
        });
    },
);

test('a pause after a space keeps the space', async () => {
    const page = await open();
    await type(page, 'red ');
    await wait(300);
    expect(page.result.current.values.search).toBe('red ');
    expect(page.url()).toBe('/?q=red');
});

test('typing that makes no difference leaves the URL and the page alone', async () => {
    const page = await open('?page=3&q=red');
    await type(page, 'red ');
    await wait(300);
    expect(page.steps).toEqual([]);
    expect(page.url()).toBe('/?page=3&q=red');
    expect(page.result.current.values.search).toBe('red ');
});

test.each<[string, (state: Page['result']['current']) => void, string]>([
    [
        'a sort order',
        (state) => state.changeSort('price-desc'),
        '/?q=red&sortBy=price&order=desc',
    ],
    ['a page size', (state) => state.changePageSize(20), '/?q=red&pageSize=20'],
    // The title changed, so page 4 of the old list means nothing.
    ['a page', (state) => state.changePage(4), '/?q=red'],
])('%s chosen while typing applies both, once', async (_, choose, url) => {
    const page = await open('?page=3');
    await type(page, 'red');
    await wait(100);
    await change(page, choose);
    expect(page.url()).toBe(url);
    await wait(300);
    expect(page.steps).toEqual([`PUSH ${url}`]);
});

test('a page chosen after typing that makes no difference is opened', async () => {
    const page = await open('?q=red&page=3');
    await type(page, 'red ');
    await change(page, (state) => state.changePage(4));
    expect(page.steps).toEqual(['PUSH /?q=red&page=4']);
});

test('two changes in one go are both kept', async () => {
    const page = await open();
    await change(page, (state) => {
        state.changeSort('title-asc');
        state.changePageSize(50);
    });
    expect(page.url()).toBe('/?sortBy=title&pageSize=50');
    expect(page.result.current.sort).toBe('title-asc');
});

test('Back drops what was typed', async () => {
    const page = await open('?category=beauty');
    await change(page, (state) => state.changePage(2));
    await type(page, 'red');
    await wait(100);
    await page.go(-1);
    expect(page.result.current.values.search).toBe('');
    await wait(300);
    expect(page.url()).toBe('/?category=beauty');
    expect(page.steps).toEqual([
        'PUSH /?category=beauty&page=2',
        'POP /?category=beauty',
    ]);
});

test('a choice after Back builds on the older view', async () => {
    const page = await open('?category=beauty');
    await change(page, (state) =>
        state.changeFilters({ category: 'groceries' }),
    );
    await page.go(-1);
    await change(page, (state) => state.changeSort('price-asc'));
    expect(page.url()).toBe('/?category=beauty&sortBy=price');
    expect(page.result.current.values.category).toBe('beauty');
});

// React can show a change when the next one is already on its way. An `act` that isn't awaited shows what the router has
// done so far, and leaves the navigation it started unfinished.
test('a choice that arrives while a newer one is on its way loses nothing', async () => {
    const page = await open();
    const { result, router } = page;
    await type(page, 'red ');
    act(() => result.current.changeSort('price-asc'));
    // The router gets there in microtasks, so React has had no time to show it.
    while (router.state.location.search === '') {
        await Promise.resolve();
    }
    expect(result.current.filters.sortBy).toBeUndefined();

    act(() => result.current.changePageSize(20));
    expect(result.current.filters).toMatchObject({ sortBy: 'price' });
    expect(result.current.filters.pageSize).toBeUndefined();
    await act(async () => {});

    expect(page.url()).toBe('/?q=red&sortBy=price&pageSize=20');
    expect(result.current.values.search).toBe('red ');
});

test('correctPage does not stop Back within the list', async () => {
    const page = await open('?category=beauty');
    await change(page, (state) =>
        state.changeFilters({ category: 'groceries' }),
    );

    act(() => void page.router.navigate(-1));
    act(() => page.result.current.correctPage(3));
    await act(async () => {});

    expect(page.url()).toBe('/?category=beauty');
    expect(page.steps.at(-1)).toBe('POP /?category=beauty');
});

test('what was typed does not stop a page that loads slowly', async () => {
    const page = await open();
    await type(page, 'red');
    await wait(100);
    await page.go('/slow');
    await wait(300);
    expect(page.url()).toBe('/');
    await page.finishLoading();
    expect(page.url()).toBe('/slow');
    expect(page.steps).toEqual(['PUSH /slow']);
});

// The router starts a navigation at once, but React shows it a moment later. The timer can run in between.
test('a link pressed right before the typed title applies is followed', async () => {
    const page = await open();
    await type(page, 'red');
    await wait(299);
    await act(async () => {
        void page.router.navigate('/slow');
        vi.advanceTimersByTime(1);
    });
    await page.finishLoading();
    expect(page.url()).toBe('/slow');
    expect(page.steps).toEqual(['PUSH /slow']);
});

test('correctPage does not stop a link pressed right before it', async () => {
    const page = await open('?page=99');
    await act(async () => {
        void page.router.navigate('/slow');
        page.result.current.correctPage(3);
    });
    await page.finishLoading();
    expect(page.steps).toEqual(['PUSH /slow']);
});

test('typing still applies after a link to the same list', async () => {
    const page = await open('?q=red');
    await page.go('/?q=red');
    await type(page, 'blue');
    await wait(300);
    expect(page.url()).toBe('/?q=blue');
});

test('correctPage does not stop a page that loads slowly', async () => {
    const page = await open('?page=99');
    await page.go('/slow');
    await change(page, (state) => state.correctPage(3));
    await page.finishLoading();
    expect(page.steps).toEqual(['PUSH /slow']);
});

test('correctPage neither applies nor loses what is being typed', async () => {
    const page = await open('?page=99');
    await type(page, 'red');
    await wait(100);
    await change(page, (state) => state.correctPage(3));
    expect(page.url()).toBe('/?page=3');
    expect(page.result.current.values.search).toBe('red');
    await wait(200);
    expect(page.url()).toBe('/?q=red');
});

test('correctPage does not undo a choice made just before it', async () => {
    const page = await open('?page=99');
    await change(page, (state) => {
        state.changeFilters({ category: 'beauty' });
        state.correctPage(3);
    });
    expect(page.url()).toBe('/?category=beauty');
});

test('correctPage still works after a choice has arrived', async () => {
    const page = await open('?page=99');
    await change(page, (state) => state.changePage(98));
    await change(page, (state) => state.correctPage(3));
    expect(page.steps).toEqual(['PUSH /?page=98', 'REPLACE /?page=3']);
});

test("a wrong price range keeps the list's prices", async () => {
    const page = await open('?maxPrice=5');
    const { filters } = page.result.current;
    await change(page, (state) => state.changeFilters({ minPrice: '10' }));
    await wait(299);
    expect(page.result.current.priceError).toBeUndefined();
    await wait(1);
    expect(page.result.current.priceError).toBe(
        "The minimum can't be higher than the maximum.",
    );
    expect(page.result.current.filters).toBe(filters);
    expect(page.result.current.values.minPrice).toBe('10');

    await type(page, 'red');
    await wait(300);
    expect(page.url()).toBe('/?q=red&maxPrice=5');
    expect(page.result.current.values.minPrice).toBe('10');

    await change(page, (state) => state.changeFilters({ minPrice: '1' }));
    await wait(300);
    expect(page.result.current.priceError).toBeUndefined();
    expect(page.url()).toBe('/?q=red&minPrice=1&maxPrice=5');
});

test.each<[string, (state: Page['result']['current']) => void, string]>([
    [
        'filter',
        (state) => state.changeFilters({ category: 'beauty' }),
        '/?category=beauty',
    ],
    ['sort order', (state) => state.changeSort('price-asc'), '/?sortBy=price'],
    ['page size', (state) => state.changePageSize(20), '/?pageSize=20'],
])('a new %s goes back to page 1', async (_, choose, url) => {
    const page = await open('?page=3');
    await change(page, choose);
    expect(page.steps).toEqual([`PUSH ${url}`]);
});

test('a typed title goes back to page 1', async () => {
    const page = await open('?page=3');
    await type(page, 'red');
    await wait(300);
    expect(page.url()).toBe('/?q=red');
});

test('a chosen page adds a history step, and the same page adds none', async () => {
    const page = await open('?q=red');
    await change(page, (state) => state.changePage(2));
    await change(page, (state) => state.changePage(2));
    expect(page.steps).toEqual(['PUSH /?q=red&page=2']);
});

test('the default order removes the sorting from the URL', async () => {
    const page = await open('?sortBy=price&order=desc');
    expect(page.result.current.sort).toBe('price-desc');
    await change(page, (state) => state.changeSort('default'));
    expect(page.url()).toBe('/');
    expect(page.result.current.sort).toBe('default');
});

test('Clear filters keeps the sort order and page size', async () => {
    const page = await open(
        '?q=a&category=beauty&maxPrice=5&sortBy=price&pageSize=20&page=2',
    );
    await change(page, (state) => state.changeFilters({ minPrice: '10' }));
    await wait(300);
    expect(page.result.current.priceError).toBeDefined();

    await change(page, (state) => state.clearFilters());
    expect(page.steps).toEqual(['PUSH /?sortBy=price&pageSize=20']);
    expect(page.result.current.priceError).toBeUndefined();
    expect(page.result.current.values).toEqual({
        search: '',
        category: '',
        minPrice: '',
        maxPrice: '',
    });
});

test('Clear filters cancels what was typed, without a history step if nothing changes', async () => {
    const page = await open('?page=3');
    await type(page, 'red');
    await change(page, (state) => state.clearFilters());
    await wait(300);
    expect(page.result.current.values.search).toBe('');
    expect(page.steps).toEqual([]);
});

test('a URL typed by hand works as it is', async () => {
    const page = await open('?order=asc&sortBy=price&category=unknown');
    await wait(300);
    expect(page.steps).toEqual([]);
    expect(page.result.current.sort).toBe('price-asc');
    expect(page.result.current.values.category).toBe('unknown');
});

test('the filters and the functions stay the same while the URL does', async () => {
    const page = await open('?q=red');
    const before = page.result.current;
    await type(page, 'redd');
    const { values, ...after } = page.result.current;
    expect(values.search).toBe('redd');
    for (const name of Object.keys(after) as (keyof typeof after)[]) {
        expect(after[name]).toBe(before[name]);
    }
});
