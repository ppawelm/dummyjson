import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { onUnauthorized, reportUnauthorized, setAccessToken } from '@/lib/auth';
import { useProducts } from '@/features/products/hooks/use-products';
import {
    withValues,
    type Product,
    type ProductValues,
} from '@/features/products/model/product';
import type { ProductFilters } from '@/features/products/model/product-filters';
import {
    getLocalChange,
    resetLocalChanges,
    startSaving,
} from '@/features/products/stores/local-changes-store';
import {
    createFakeDummyJson,
    type FakeDummyJson,
} from '@/testing/fake-dummyjson';
import products from '@/testing/fixtures/products.json';
import { renderHookWithQuery } from '@/testing/render-with-query';
import { useCreateProduct } from './use-create-product';
import { useDeleteProduct } from './use-delete-product';
import { useUpdateProduct } from './use-update-product';

let fake: FakeDummyJson;

beforeEach(() => {
    fake = createFakeDummyJson();
    vi.stubGlobal('fetch', fake.fetch);
    setAccessToken('t');
    resetLocalChanges();
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    focusManager.setFocused(undefined);
    onlineManager.setOnline(true);
});

const valuesOf = (product: Product): ProductValues => ({
    title: product.title,
    description: product.description,
    category: product.category,
    price: product.price,
    images: product.images,
});

const product1 = valuesOf(products[0]);
const product2 = valuesOf(products[1]);

/** Holds every write (non-GET) request until the returned function is called. Reads go through at once. */
function holdWrites(): () => Promise<void> {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
        release = resolve;
    });
    const held: typeof fetch = async (input, init) => {
        if ((init?.method ?? 'GET') !== 'GET') {
            await gate;
        }
        return fake.fetch(input, init);
    };
    vi.stubGlobal('fetch', held);
    return () => act(async () => release());
}

const focusWindow = () =>
    act(() => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
    });

// Lets queued fetches and renders run, so a test can check that nothing was sent.
const settle = () => act(() => new Promise((r) => setTimeout(r, 20)));

const writes = () => fake.requests.filter((r) => !r.startsWith('GET '));

test('the brief scenario: an edited product leaves the filtered list and stays out after a refetch', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const filters: ProductFilters = { category: 'beauty', page: 1 };
    const { result } = renderHookWithQuery(() => ({
        list: useProducts(filters),
        update: useUpdateProduct(),
    }));
    await waitFor(() => expect(result.current.list.data).toBeDefined());
    expect(result.current.list.data?.rows.map((p) => p.id)).toEqual([
        1, 2, 3, 4, 5,
    ]);

    const release = holdWrites();
    act(() => {
        result.current.update.mutate({
            id: 1,
            values: { ...product1, category: 'furniture' },
        });
    });
    // It leaves the rows before DummyJSON has answered.
    await waitFor(() =>
        expect(result.current.list.data?.rows.map((p) => p.id)).toEqual([
            2, 3, 4, 5,
        ]),
    );
    expect(result.current.list.data?.total).toBe(4);
    expect(writes()).toEqual([]);

    await release();
    await waitFor(() => expect(result.current.update.isSuccess).toBe(true));
    expect(writes()).toEqual(['PATCH /auth/products/1']);
    await waitFor(() =>
        expect(result.current.list.isPlaceholderData).toBe(false),
    );

    const before = fake.requests.length;
    vi.setSystemTime(start + 11_000);
    focusWindow();
    await waitFor(() => expect(fake.requests.length).toBeGreaterThan(before));
    await settle();
    // The refetched list has product 1 back in beauty; the local change still keeps it out.
    expect(fake.requests.at(-1)).toBe('GET /auth/products?limit=0');
    expect(result.current.list.data?.rows.map((p) => p.id)).toEqual([
        2, 3, 4, 5,
    ]);
    expect(result.current.list.data).toMatchObject({
        total: 4,
        page: 1,
        pageCount: 1,
    });
});

test('a create shows at once and sends POST /auth/products/add', async () => {
    const { result } = renderHookWithQuery(() => useCreateProduct());
    const values = { ...product1, title: 'New lipstick' };

    const release = holdWrites();
    act(() => {
        result.current.mutate(values);
    });
    await waitFor(() =>
        expect(getLocalChange(-1)).toEqual({
            kind: 'created',
            product: withValues(-1, values),
        }),
    );
    expect(writes()).toEqual([]);

    await release();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(writes()).toEqual(['POST /auth/products/add']);
    expect(getLocalChange(-1)).toEqual({
        kind: 'created',
        product: withValues(-1, values),
    });
    expect(startSaving(-1)).toBe(true);
});

test('a double click on Create sends one request and refuses the second call', async () => {
    const { result } = renderHookWithQuery(() => useCreateProduct());
    let first!: Promise<void>;
    let secondRefused!: Promise<void>;
    act(() => {
        first = result.current.mutateAsync(product1);
        secondRefused = expect(
            result.current.mutateAsync(product1),
        ).rejects.toThrow('This product is already being saved.');
    });
    await act(async () => {
        await first;
        await secondRefused;
    });
    expect(writes()).toEqual(['POST /auth/products/add']);
    expect(getLocalChange(-1)).toEqual({
        kind: 'created',
        product: withValues(-1, product1),
    });
    expect(getLocalChange(-2)).toBeUndefined();
});

test('a write that throws before its request leaves the product free to save again', async () => {
    const { result } = renderHookWithQuery(() => useUpdateProduct());
    const broken = { ...product1, images: undefined as unknown as string[] };
    await act(async () => {
        await expect(
            result.current.mutateAsync({ id: 1, values: broken }),
        ).rejects.toBeInstanceOf(TypeError);
    });
    expect(getLocalChange(1)).toBeUndefined();

    await act(() => result.current.mutateAsync({ id: 1, values: product1 }));
    expect(writes()).toEqual(['PATCH /auth/products/1']);
});

test('a failed create removes the product from the list', async () => {
    const filters: ProductFilters = { page: 1 };
    const { result } = renderHookWithQuery(() => ({
        list: useProducts(filters),
        create: useCreateProduct(),
    }));
    await waitFor(() => expect(result.current.list.data).toBeDefined());
    const values = { ...product1, title: 'Never saved' };
    fake.failNext('POST', '/auth/products/add', 500);

    const release = holdWrites();
    let fails!: Promise<void>;
    act(() => {
        fails = expect(
            result.current.create.mutateAsync(values),
        ).rejects.toMatchObject({ status: 500 });
    });
    await waitFor(() =>
        expect(result.current.list.data?.rows[0]).toEqual({
            ...withValues(-1, values),
            status: 'new',
            saving: true,
        }),
    );

    await release();
    await act(() => fails);
    expect(writes()).toEqual(['POST /auth/products/add']);
    expect(getLocalChange(-1)).toBeUndefined();
    await waitFor(() =>
        expect(result.current.list.isPlaceholderData).toBe(false),
    );
    expect(result.current.list.data?.rows.map((p) => p.id)).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
});

test('a failed edit restores the product', async () => {
    const { result } = renderHookWithQuery(() => useUpdateProduct());
    const first = { ...product1, title: 'First edit' };
    await act(() => result.current.mutateAsync({ id: 1, values: first }));

    fake.failNext('PATCH', '/auth/products/1', 500);
    await act(async () => {
        await expect(
            result.current.mutateAsync({
                id: 1,
                values: { ...product1, title: 'Second edit' },
            }),
        ).rejects.toMatchObject({ status: 500 });
    });
    expect(getLocalChange(1)).toEqual({
        kind: 'edited',
        product: withValues(1, first),
    });
    expect(startSaving(1)).toBe(true);
});

test('a failed delete brings the product back', async () => {
    const { result } = renderHookWithQuery(() => useDeleteProduct());
    fake.failNext('DELETE', '/auth/products/1', 500);
    await act(async () => {
        await expect(result.current.mutateAsync(1)).rejects.toBeInstanceOf(
            ApiError,
        );
    });
    expect(writes()).toEqual(['DELETE /auth/products/1']);
    expect(getLocalChange(1)).toBeUndefined();
    await waitFor(() => expect(result.current.isError).toBe(true));
});

test("one product's failed write keeps another's success", async () => {
    const { result } = renderHookWithQuery(() => ({
        first: useUpdateProduct(),
        second: useUpdateProduct(),
    }));
    const edited1 = { ...product1, title: 'Edited one' };
    const edited2 = { ...product2, title: 'Edited two' };
    fake.failNext('PATCH', '/auth/products/2', 500);

    const release = holdWrites();
    let one!: Promise<void>;
    let twoFails!: Promise<void>;
    act(() => {
        one = result.current.first.mutateAsync({ id: 1, values: edited1 });
        twoFails = expect(
            result.current.second.mutateAsync({ id: 2, values: edited2 }),
        ).rejects.toMatchObject({ status: 500 });
    });
    await waitFor(() => expect(getLocalChange(2)).toBeDefined());
    expect(getLocalChange(1)).toBeDefined();

    await release();
    await act(async () => {
        await one;
        await twoFails;
    });
    expect(getLocalChange(1)).toEqual({
        kind: 'edited',
        product: withValues(1, edited1),
    });
    expect(getLocalChange(2)).toBeUndefined();
});

test('editing or deleting a created product sends no request', async () => {
    const { result } = renderHookWithQuery(() => ({
        create: useCreateProduct(),
        update: useUpdateProduct(),
        remove: useDeleteProduct(),
    }));
    await act(() => result.current.create.mutateAsync(product1));
    expect(writes()).toEqual(['POST /auth/products/add']);

    const edited = { ...product1, title: 'Renamed' };
    await act(() =>
        result.current.update.mutateAsync({ id: -1, values: edited }),
    );
    expect(getLocalChange(-1)).toEqual({
        kind: 'created',
        product: withValues(-1, edited),
    });

    await act(() => result.current.remove.mutateAsync(-1));
    expect(getLocalChange(-1)).toBeUndefined();
    await settle();
    expect(writes()).toEqual(['POST /auth/products/add']);
    expect(startSaving(-1)).toBe(true);
});

test('a second write to the same product is refused while the first runs', async () => {
    const { result } = renderHookWithQuery(() => ({
        update: useUpdateProduct(),
        remove: useDeleteProduct(),
    }));
    const edited = { ...product1, title: 'Saved once' };

    const release = holdWrites();
    let first!: Promise<void>;
    act(() => {
        first = result.current.update.mutateAsync({ id: 1, values: edited });
    });
    await waitFor(() => expect(getLocalChange(1)).toBeDefined());

    await act(async () => {
        await expect(
            result.current.update.mutateAsync({
                id: 1,
                values: { ...product1, title: 'Saved twice' },
            }),
        ).rejects.toThrow('This product is already being saved.');
        await expect(result.current.remove.mutateAsync(1)).rejects.toThrow(
            'This product is already being saved.',
        );
    });
    expect(getLocalChange(1)).toEqual({
        kind: 'edited',
        product: withValues(1, edited),
    });

    await release();
    await act(() => first);
    await settle();
    expect(writes()).toEqual(['PATCH /auth/products/1']);
    expect(getLocalChange(1)).toEqual({
        kind: 'edited',
        product: withValues(1, edited),
    });
});

test('deleting from a server page fills the page up and lowers the total by one', async () => {
    const filters: ProductFilters = { page: 1 };
    const { result } = renderHookWithQuery(() => ({
        list: useProducts(filters),
        remove: useDeleteProduct(),
    }));
    await waitFor(() => expect(result.current.list.data).toBeDefined());
    expect(result.current.list.data?.total).toBe(194);

    await act(() => result.current.remove.mutateAsync(1));
    await waitFor(() =>
        expect(result.current.list.isPlaceholderData).toBe(false),
    );
    expect(writes()).toEqual(['DELETE /auth/products/1']);
    expect(result.current.list.data?.rows.map((p) => p.id)).toEqual([
        2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(result.current.list.data?.total).toBe(193);
});

test('onError receives the typed values after the caller unmounted', async () => {
    const onError = vi.fn();
    const onSuccess = vi.fn();
    const { result, unmount } = renderHookWithQuery(() =>
        useUpdateProduct({ onError, onSuccess }),
    );
    const typed = { ...product1, title: 'Typed but lost' };
    fake.failNext('PATCH', '/auth/products/1', 500);

    const release = holdWrites();
    act(() => {
        result.current.mutate({ id: 1, values: typed });
    });
    await waitFor(() => expect(getLocalChange(1)).toBeDefined());
    unmount();

    await release();
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError).toHaveBeenCalledWith(expect.any(ApiError), {
        id: 1,
        values: typed,
    });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(getLocalChange(1)).toBeUndefined();
});

test('a write offline fails at once and rolls back', async () => {
    onlineManager.setOnline(false);
    const { result } = renderHookWithQuery(() => useDeleteProduct());
    fake.failNext('DELETE', '/auth/products/1', null);
    await act(async () => {
        await expect(result.current.mutateAsync(1)).rejects.toMatchObject({
            status: null,
        });
    });
    // Not paused until the browser is back online: the request was sent and failed.
    expect(writes()).toEqual(['DELETE /auth/products/1']);
    expect(getLocalChange(1)).toBeUndefined();
    expect(startSaving(1)).toBe(true);
});

test('a write that settles after log-out leaves the new session alone', async () => {
    const { result } = renderHookWithQuery(() => useUpdateProduct());
    const first = { ...product1, title: 'Before log-out' };
    await act(() => result.current.mutateAsync({ id: 1, values: first }));

    fake.failNext('PATCH', '/auth/products/1', 500);
    const release = holdWrites();
    let fails!: Promise<void>;
    act(() => {
        fails = expect(
            result.current.mutateAsync({
                id: 1,
                values: { ...product1, title: 'During log-out' },
            }),
        ).rejects.toMatchObject({ status: 500 });
    });
    await waitFor(() =>
        expect(getLocalChange(1)).not.toEqual({
            kind: 'edited',
            product: withValues(1, first),
        }),
    );

    act(() => {
        resetLocalChanges();
    });
    // A write for the same id in the new session.
    expect(startSaving(1)).toBe(true);

    await release();
    await act(() => fails);
    // No rollback into the new session, and its write is still marked as saving.
    expect(getLocalChange(1)).toBeUndefined();
    expect(startSaving(1)).toBe(false);
});

test.each([
    ['create', 'succeeds', undefined],
    ['create', 'fails', 500],
    ['update', 'succeeds', undefined],
    ['update', 'fails', 500],
    ['remove', 'succeeds', undefined],
    ['remove', 'fails', 500],
] as const)(
    'a %s that %s after log-out calls no callback',
    async (kind, _, status) => {
        const callbacks = { onSuccess: vi.fn(), onError: vi.fn() };
        const { result } = renderHookWithQuery(() => ({
            create: useCreateProduct(callbacks),
            update: useUpdateProduct(callbacks),
            remove: useDeleteProduct(callbacks),
        }));
        if (status !== undefined) {
            for (const method of ['POST', 'PATCH', 'DELETE']) {
                fake.failNext(method, '/auth/products/', status);
            }
        }
        const release = holdWrites();
        act(() => {
            const { create, update, remove } = result.current;
            if (kind === 'create') {
                create.mutate(product1);
            } else if (kind === 'update') {
                update.mutate({ id: 1, values: product1 });
            } else {
                remove.mutate(1);
            }
        });
        const id = kind === 'create' ? -1 : 1;
        await waitFor(() => expect(getLocalChange(id)).toBeDefined());

        act(() => resetLocalChanges());
        await release();

        await waitFor(() => expect(result.current[kind].isPending).toBe(false));
        expect(writes()).toHaveLength(1);
        expect(callbacks.onSuccess).not.toHaveBeenCalled();
        expect(callbacks.onError).not.toHaveBeenCalled();
    },
);

/** Signs out on a 401, as `listenForSessionExpiry` does in the app. Returns a function that stops it. */
const logOutOn401 = () =>
    onUnauthorized(() => {
        setAccessToken(null);
        resetLocalChanges();
    });

function renderWrites() {
    const callbacks = {
        onSuccess: vi.fn(),
        onError: vi.fn(),
        onSessionExpired: vi.fn(),
    };
    const { result } = renderHookWithQuery(() => ({
        create: useCreateProduct(callbacks),
        update: useUpdateProduct(callbacks),
    }));
    return { result, callbacks };
}

test.each([
    ['its own 401', 401, false],
    ['a 401 after another request got one', 401, true],
    ['a success after another request got a 401', undefined, true],
    ['a server error after another request got a 401', 500, true],
])(
    'a write that ends with %s calls only onSessionExpired, with the typed values',
    async (_, status, otherFirst) => {
        const stop = logOutOn401();
        const { result, callbacks } = renderWrites();
        if (status !== undefined) {
            fake.failNext('PATCH', '/auth/products/1', status);
        }
        const release = holdWrites();
        act(() => result.current.update.mutate({ id: 1, values: product1 }));
        await waitFor(() => expect(getLocalChange(1)).toBeDefined());

        if (otherFirst) {
            act(() => reportUnauthorized('t'));
        }
        await release();

        await waitFor(() =>
            expect(callbacks.onSessionExpired.mock.calls).toEqual([
                [{ id: 1, values: product1 }],
            ]),
        );
        expect(callbacks.onSuccess).not.toHaveBeenCalled();
        expect(callbacks.onError).not.toHaveBeenCalled();
        expect(getLocalChange(1)).toBeUndefined();
        stop();
    },
);

test.each([
    ['a 401 is an expired session', () => reportUnauthorized('t'), 1],
    ['signing out by hand is not', () => {}, 0],
])(
    'a save on a page that is still open after the session ended: %s',
    async (_, end, times) => {
        const stop = logOutOn401();
        const { result, callbacks } = renderWrites();
        act(() => {
            end();
            setAccessToken(null);
            resetLocalChanges();
        });

        act(() => result.current.create.mutate(product1));

        await waitFor(() => expect(result.current.create.isError).toBe(true));
        expect(callbacks.onSessionExpired).toHaveBeenCalledTimes(times);
        expect(callbacks.onError).not.toHaveBeenCalled();
        expect(writes()).toEqual([]);
        stop();
    },
);

test('a write from before a sign-out stays silent when a later session expires', async () => {
    const stop = logOutOn401();
    const { result, callbacks } = renderWrites();
    const release = holdWrites();
    act(() => result.current.update.mutate({ id: 1, values: product1 }));
    await waitFor(() => expect(getLocalChange(1)).toBeDefined());
    act(() => {
        // Someone signs out, the next person signs in, and that session expires.
        setAccessToken(null);
        resetLocalChanges();
        setAccessToken('second');
        reportUnauthorized('second');
    });

    await release();

    await waitFor(() => expect(result.current.update.isPending).toBe(false));
    expect(callbacks.onSessionExpired).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).not.toHaveBeenCalled();
    stop();
});

test('useUpdateProduct reports isSaving while its write runs', async () => {
    const { result } = renderHookWithQuery(() => useUpdateProduct());
    expect(result.current.isSaving(1)).toBe(false);

    const release = holdWrites();
    let saved!: Promise<void>;
    act(() => {
        saved = result.current.mutateAsync({ id: 1, values: product1 });
    });
    await waitFor(() => expect(result.current.isSaving(1)).toBe(true));

    await release();
    await act(() => saved);
    expect(result.current.isSaving(1)).toBe(false);
});

test.each([
    ['useCreateProduct', () => useCreateProduct().prefetch],
    ['useUpdateProduct', () => useUpdateProduct().prefetch],
])(
    '%s loads the full list only when asked, and once while it is fresh',
    async (_, usePrefetch) => {
        const { result } = renderHookWithQuery(usePrefetch);
        await settle();
        expect(fake.requests).toEqual([]);

        act(() => result.current());
        await settle();
        act(() => result.current());
        await settle();
        expect(fake.requests).toEqual(['GET /auth/products?limit=0']);
    },
);

test('prefetch sends nothing when the full list is fresh', async () => {
    const filters: ProductFilters = { page: 1, minPrice: 10 };
    const list = renderHookWithQuery(() => useProducts(filters));
    await waitFor(() => expect(list.result.current.data).toBeDefined());
    const before = fake.requests.length;

    const { result } = renderHookWithQuery(() => useUpdateProduct(), {
        client: list.client,
    });
    act(() => result.current.prefetch());
    await settle();
    expect(fake.requests).toHaveLength(before);
});

test("delete callbacks receive the deleted product's id", async () => {
    const onSuccess = vi.fn();
    const { result } = renderHookWithQuery(() =>
        useDeleteProduct({ onSuccess }),
    );
    await act(() => result.current.mutateAsync(1));
    expect(onSuccess).toHaveBeenCalledWith(1);
});

test('useDeleteProduct loads the full list only when asked, and once while it is fresh', async () => {
    const { result } = renderHookWithQuery(() => useDeleteProduct());
    await settle();
    expect(fake.requests).toEqual([]);

    act(() => result.current.prefetch());
    await settle();
    act(() => result.current.prefetch());
    await settle();
    expect(fake.requests).toEqual(['GET /auth/products?limit=0']);
});

test('only the row whose write is running is marked as saving, until the write settles', async () => {
    const { result } = renderHookWithQuery(() => ({
        list: useProducts({ page: 1 }),
        update: useUpdateProduct(),
    }));
    await waitFor(() => expect(result.current.list.data).toBeDefined());
    expect(result.current.list.data?.rows.some((r) => 'saving' in r)).toBe(
        false,
    );

    const release = holdWrites();
    act(() => {
        result.current.update.mutate({
            id: 2,
            values: { ...product2, title: 'Renamed' },
        });
    });
    await waitFor(() =>
        expect(
            result.current.list.data?.rows
                .filter((r) => r.saving)
                .map((r) => r.id),
        ).toEqual([2]),
    );
    const others = result.current.list.data?.rows.filter((r) => r.id !== 2);
    expect(others?.every((r) => !('saving' in r))).toBe(true);

    await release();
    await waitFor(() => expect(result.current.update.isSuccess).toBe(true));
    await waitFor(() =>
        expect(result.current.list.data?.rows.some((r) => 'saving' in r)).toBe(
            false,
        ),
    );
    expect(
        result.current.list.data?.rows.find((r) => r.id === 2),
    ).toMatchObject({ title: 'Renamed', status: 'edited' });
});

test('a created product is marked as saving while its request runs', async () => {
    const { result } = renderHookWithQuery(() => ({
        list: useProducts({ page: 1 }),
        create: useCreateProduct(),
    }));
    await waitFor(() => expect(result.current.list.data).toBeDefined());

    const release = holdWrites();
    act(() => {
        result.current.create.mutate({ ...product1, title: 'Fresh' });
    });
    await waitFor(() =>
        expect(result.current.list.data?.rows[0]).toMatchObject({
            id: -1,
            status: 'new',
            saving: true,
        }),
    );
    await release();
    await waitFor(() =>
        expect(result.current.list.data?.rows[0]).not.toHaveProperty('saving'),
    );
});

test('a failed write clears the mark on the row', async () => {
    const { result } = renderHookWithQuery(() => ({
        list: useProducts({ page: 1 }),
        update: useUpdateProduct(),
    }));
    await waitFor(() => expect(result.current.list.data).toBeDefined());
    const row = () => result.current.list.data?.rows.find((r) => r.id === 2);
    fake.failNext('PATCH', '/auth/products/2', 500);

    const release = holdWrites();
    act(() => {
        result.current.update.mutate({
            id: 2,
            values: { ...product2, title: 'Renamed' },
        });
    });
    await waitFor(() =>
        expect(row()).toMatchObject({ title: 'Renamed', saving: true }),
    );

    await release();
    await waitFor(() => expect(result.current.update.isError).toBe(true));
    await waitFor(() => expect(row()).toEqual(products[1]));
});

test('rows that are not being saved keep their object when another row starts saving', async () => {
    const { result } = renderHookWithQuery(() => useProducts({ page: 1 }));
    await waitFor(() => expect(result.current.data).toBeDefined());
    const before = result.current.data!.rows;

    act(() => void startSaving(before[1].id));

    const after = result.current.data!.rows;
    expect(after[1]).toEqual({ ...before[1], saving: true });
    expect(after).toHaveLength(before.length);
    after.forEach((row, index) => {
        if (index !== 1) {
            expect(row).toBe(before[index]);
        }
    });
});
