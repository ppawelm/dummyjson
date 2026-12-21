import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { http } from 'msw/http';
import { Toaster } from '@/components/ui/toast/toast';
import { setAccessToken } from '@/lib/auth';
import {
    API_REQUESTS,
    createFakeDummyJson,
    type FakeDummyJson,
} from '@/testing/fake-dummyjson';
import products from '@/testing/fixtures/products.json';
import { renderWithQuery } from '@/testing/render-with-query';
import { server } from '@/testing/server';
import type { Product, ProductRow } from '../../model/product';
import {
    getLocalChange,
    recordChange,
    resetLocalChanges,
    useLocalChange,
} from '../../stores/local-changes-store';
import { DeleteProduct } from './delete-product';

const apple: ProductRow<Product> = products[15];
const beefSteak: ProductRow<Product> = products[16];
const bananaBread: ProductRow<Product> = {
    ...apple,
    id: -1,
    title: 'Banana Bread',
    status: 'new',
};

const APPLE_DELETED =
    'Product deleted: Apple stays out of the list until you refresh the page.';
const APPLE_NOT_DELETED =
    'Product not deleted: Apple was put back. Please try again.';

let fake: FakeDummyJson;
// jsdom has no `scrollIntoView`.
const scrollIntoView =
    vi.fn<(this: Element, options?: ScrollIntoViewOptions) => void>();

beforeEach(() => {
    fake = createFakeDummyJson();
    server.use(fake.handler);
    setAccessToken('t');
    resetLocalChanges();
    scrollIntoView.mockReset();
    Element.prototype.scrollIntoView = scrollIntoView;
});
afterEach(() => {
    setAccessToken(null);
    Reflect.deleteProperty(Element.prototype, 'getAnimations');
});

function Opener({
    product,
    onOpen,
}: {
    product: ProductRow;
    onOpen: (product: ProductRow) => void;
}) {
    // Like the list, the row goes away when its product is deleted.
    const gone = useLocalChange(product.id)?.kind === 'deleted';
    return gone ? null : (
        <button onClick={() => onOpen(product)}>Delete {product.title}</button>
    );
}

/** The part of the products page that this component needs: rows with a delete button, and the count line. */
function Page({
    rows,
    onConfirm,
    onClose,
    withCountLine,
}: {
    rows: ProductRow[];
    onConfirm: () => void;
    onClose: () => void;
    withCountLine: boolean;
}) {
    const [product, setProduct] = useState<ProductRow | null>(null);
    const [left, setLeft] = useState(false);
    const countRef = useRef<HTMLParagraphElement>(null);

    if (left) {
        return <p>Another page</p>;
    }
    return (
        <>
            {withCountLine && (
                <p ref={countRef} tabIndex={-1}>
                    Count line
                </p>
            )}
            {rows.map((row) => (
                <Opener key={row.id} product={row} onOpen={setProduct} />
            ))}
            <button onClick={() => setLeft(true)}>Leave</button>
            <DeleteProduct
                product={product}
                onConfirm={onConfirm}
                onClose={() => {
                    onClose();
                    setProduct(null);
                }}
                focusAfterDelete={withCountLine ? countRef : undefined}
            />
        </>
    );
}

function setup({
    rows = [apple, beefSteak],
    withCountLine = true,
    onConfirm = vi.fn(),
}: {
    rows?: ProductRow[];
    withCountLine?: boolean;
    onConfirm?: () => void;
} = {}) {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithQuery(
        <Toaster>
            <Page
                rows={rows}
                onConfirm={onConfirm}
                onClose={onClose}
                withCountLine={withCountLine}
            />
        </Toaster>,
    );
    const opener = (title: string) =>
        screen.getByRole('button', { name: `Delete ${title}` });
    const press = async (name: string) =>
        user.click(await screen.findByRole('button', { name }));
    const open = async (title: string) => {
        await user.click(opener(title));
        // Focus moves in a moment after the dialog opens.
        await waitFor(() =>
            expect(
                screen.getByRole('button', { name: 'Cancel' }),
            ).toHaveFocus(),
        );
    };
    return { user, onConfirm, onClose, opener, open, press };
}

/** Holds every DELETE until `release(id)` is called. Reads go through at once. */
function holdDeletes() {
    const held = new Map<string, () => void>();
    // Answers nothing, so the fake answers after the wait.
    server.use(
        http.delete(API_REQUESTS, async ({ request }) => {
            await new Promise<void>((resolve) =>
                held.set(new URL(request.url).pathname, resolve),
            );
        }),
    );
    return async (id: number) => {
        const path = `/auth/products/${id}`;
        await waitFor(() => expect(held.has(path)).toBe(true));
        await act(async () => held.get(path)?.());
    };
}

/** jsdom has no animations, so a dialog is gone at once. This makes it fade out until the returned function is called. */
function holdFade() {
    let finish!: () => void;
    const finished = new Promise<void>((resolve) => {
        finish = resolve;
    });
    Element.prototype.getAnimations = () => [
        { finished, effect: null } as unknown as Animation,
    ];
    return () =>
        act(async () => {
            Element.prototype.getAnimations = () => [];
            finish();
        });
}

const deletes = () => fake.requests.filter((r) => r.startsWith('DELETE '));

/** The toasts on screen, as "title: description". `hidden`, because some are hidden from the role tree for a moment. */
const toasts = () =>
    within(screen.getByLabelText('Notifications'))
        .queryAllByRole('heading', { hidden: true })
        .map(
            (title) =>
                `${title.textContent}: ${title.nextElementSibling?.textContent}`,
        );

// Lets queued requests, timers and renders run, so a test can check that something did not happen.
const settle = () => act(() => new Promise((r) => setTimeout(r, 30)));

test('opening the dialog loads the full list once and deletes nothing', async () => {
    const { open } = setup();
    await settle();
    expect(fake.requests).toEqual([]);

    await open('Apple');

    expect(
        screen.getByRole('alertdialog', { name: 'Delete Apple?' }),
    ).toHaveAccessibleDescription(
        'It disappears from the catalog until you refresh the page. DummyJSON does not really delete it.',
    );
    await settle();
    expect(fake.requests).toEqual(['GET /auth/products?limit=0']);
});

test('Delete closes the dialog at once, moves to the count line, and shows the toast after the response', async () => {
    const release = holdDeletes();
    const { open, press, onClose } = setup();
    await open('Apple');

    await press('Delete');

    expect(onClose).toHaveBeenCalledOnce();
    const count = screen.getByText('Count line');
    await waitFor(() => expect(count).toHaveFocus());
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
    expect(scrollIntoView.mock.contexts[0]).toBe(count);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    await settle();
    expect(toasts()).toEqual([]);

    await release(16);

    await waitFor(() => expect(toasts()).toEqual([APPLE_DELETED]));
    expect(deletes()).toEqual(['DELETE /auth/products/16']);
    expect(onClose).toHaveBeenCalledOnce();
    expect(count).toHaveFocus();
});

test.each([
    [
        'Cancel',
        (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Enter}'),
    ],
    [
        'Escape',
        (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}'),
    ],
])('%s sends nothing and returns focus to the opener', async (_name, leave) => {
    const { user, open, opener, onConfirm, onClose } = setup();
    await open('Apple');

    await leave(user);

    await waitFor(() => expect(opener('Apple')).toHaveFocus());
    expect(onClose).toHaveBeenCalledOnce();
    await settle();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(deletes()).toEqual([]);
    expect(getLocalChange(16)).toBeUndefined();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(toasts()).toEqual([]);
});

test('Cancel after an earlier confirmed delete still returns focus to its own opener', async () => {
    const { open, press, opener } = setup();
    await open('Apple');
    await press('Delete');
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());

    await open('Beef Steak');
    await press('Cancel');

    await waitFor(() => expect(opener('Beef Steak')).toHaveFocus());
    await settle();
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(deletes()).toEqual(['DELETE /auth/products/16']);
});

test.each([
    ['a server error', 500],
    ['a network failure', null],
])('%s puts the product back and says so', async (_name, status) => {
    fake.failNext('DELETE', '/auth/products/16', status);
    const { open, press, opener } = setup();
    await open('Apple');

    await press('Delete');

    await waitFor(() => expect(toasts()).toEqual([APPLE_NOT_DELETED]));
    expect(opener('Apple')).toBeInTheDocument();
    expect(getLocalChange(16)).toBeUndefined();
    expect(screen.getByText('Count line')).toHaveFocus();
});

test('after a failed delete, the same product can be deleted again', async () => {
    fake.failNext('DELETE', '/auth/products/16', 500);
    const { open, press } = setup();
    await open('Apple');
    await press('Delete');
    await waitFor(() => expect(toasts()).toEqual([APPLE_NOT_DELETED]));

    await open('Apple');
    await press('Delete');

    await waitFor(() => expect(toasts()).toContain(APPLE_DELETED));
    expect(deletes()).toHaveLength(2);
});

test('a created product has its own texts and sends no DELETE', async () => {
    recordChange(-1, { kind: 'created', product: bananaBread });
    const { open, press } = setup({ rows: [bananaBread] });
    await open('Banana Bread');

    expect(
        screen.getByRole('alertdialog', { name: 'Delete Banana Bread?' }),
    ).toHaveAccessibleDescription(
        'You created it in this session, so it will be gone for good.',
    );
    await press('Delete');

    await waitFor(() =>
        expect(toasts()).toEqual([
            'Product deleted: Banana Bread is gone for good.',
        ]),
    );
    await settle();
    expect(deletes()).toEqual([]);
    expect(getLocalChange(-1)).toBeUndefined();
});

test('an expired session shows no toast', async () => {
    fake.failNext('DELETE', '/auth/products/16', 401);
    const { open, press } = setup();
    await open('Apple');

    await press('Delete');

    await waitFor(() => expect(deletes()).toHaveLength(1));
    await settle();
    expect(toasts()).toEqual([]);
});

test.each([
    ['success', undefined, APPLE_DELETED],
    ['failure', 500, APPLE_NOT_DELETED],
])(
    'the %s toast still shows after the component is gone',
    async (_name, status, expected) => {
        if (status !== undefined) {
            fake.failNext('DELETE', '/auth/products/16', status);
        }
        const release = holdDeletes();
        const { open, press } = setup();
        await open('Apple');
        await press('Delete');
        await press('Leave');
        expect(screen.getByText('Another page')).toBeInTheDocument();

        await release(16);

        await waitFor(() => expect(toasts()).toEqual([expected]));
    },
);

test('two quick deletes each get their own name, also when the first is answered last', async () => {
    const release = holdDeletes();
    const { open, press } = setup();
    await open('Apple');
    await press('Delete');
    await open('Beef Steak');
    await press('Delete');

    await release(17);
    await waitFor(() =>
        expect(toasts()).toEqual([
            'Product deleted: Beef Steak stays out of the list until you refresh the page.',
        ]),
    );
    await release(16);

    await waitFor(() => expect(toasts()).toHaveLength(2));
    expect(toasts()).toContain(APPLE_DELETED);
});

test('while the dialog fades out it keeps the name, and a second click does nothing', async () => {
    const { open, user, onClose } = setup();
    await open('Apple');
    const finishFade = holdFade();
    const button = screen.getByRole('button', { name: 'Delete' });

    await user.dblClick(button);

    expect(button).toBeInTheDocument();
    expect(screen.getByText('Delete Apple?')).toBeInTheDocument();
    await waitFor(() => expect(toasts()).toEqual([APPLE_DELETED]));
    // Also when the first delete has already been answered.
    await user.click(button);
    await finishFade();
    await waitFor(() => expect(button).not.toBeInTheDocument());
    await settle();
    expect(deletes()).toEqual(['DELETE /auth/products/16']);
    expect(toasts()).toEqual([APPLE_DELETED]);
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByText('Count line')).toHaveFocus();
});

test('two clicks in the same tick send one request and show one toast', async () => {
    const { open, onConfirm, onClose } = setup();
    await open('Apple');
    const button = screen.getByRole('button', { name: 'Delete' });

    // Both come before React has rendered the closed dialog.
    act(() => {
        button.click();
        button.click();
    });

    await waitFor(() => expect(toasts()).toEqual([APPLE_DELETED]));
    await settle();
    expect(toasts()).toEqual([APPLE_DELETED]);
    expect(deletes()).toEqual(['DELETE /auth/products/16']);
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
});

test.each([apple, bananaBread])(
    'onConfirm comes while $title is still there, and before onClose',
    async (product) => {
        if (product.status === 'new') {
            recordChange(product.id, { kind: 'created', product });
        }
        const before = getLocalChange(product.id);
        const seen: unknown[] = [];
        const { open, press, onConfirm, onClose } = setup({
            rows: [product],
            onConfirm: vi.fn(() => seen.push(getLocalChange(product.id))),
        });
        await open(product.title);
        expect(onConfirm).not.toHaveBeenCalled();

        await press('Delete');

        expect(seen).toEqual([before]);
        expect(onConfirm).toHaveBeenCalledBefore(onClose);
        await waitFor(() =>
            expect(getLocalChange(product.id)).not.toEqual(before),
        );
    },
);

test('without a focus target, a confirmed delete falls back to the default', async () => {
    // Its button stays in this test page, so the default has somewhere to go.
    recordChange(-1, { kind: 'created', product: bananaBread });
    const { open, press, opener } = setup({
        rows: [bananaBread],
        withCountLine: false,
    });
    await open('Banana Bread');

    await press('Delete');

    await waitFor(() => expect(opener('Banana Bread')).toHaveFocus());
    await settle();
    expect(scrollIntoView).not.toHaveBeenCalled();
});
