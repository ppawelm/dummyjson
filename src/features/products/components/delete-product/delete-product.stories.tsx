import { useRef, useState } from 'react';
import type { StoryContext } from '@storybook/react-vite';
import { expect, screen, waitFor, within } from 'storybook/test';
import { Button } from '@/components/ui/button/button';
import { Text } from '@/components/ui/text/text';
import { Toaster } from '@/components/ui/toast/toast';
import { setAccessToken } from '@/lib/auth';
import preview from '../../../../../.storybook/preview';
import type { Product, ProductRow } from '../../model/product';
import { DeleteProduct } from './delete-product';

const apple: ProductRow<Product> = {
    id: 16,
    title: 'Apple',
    description: '',
    category: 'groceries',
    price: 1.99,
    images: [],
    thumbnail: '',
};
const bananaBread: ProductRow<Product> = {
    ...apple,
    id: -1,
    title: 'Banana Bread',
    status: 'new',
};
/** The fake API refuses to delete this one. */
const refusedApple: ProductRow<Product> = { ...apple, id: 500 };

/** Answers every request of these stories, so none can reach the real API. */
const fakeDummyJson: typeof fetch = async (input, init) => {
    if (init?.method !== 'DELETE') {
        return Response.json({ products: [], total: 0, skip: 0, limit: 0 });
    }
    const id = Number(String(input).split('/').at(-1));
    return id === refusedApple.id
        ? Response.json({ message: 'Fake failure' }, { status: 500 })
        : Response.json({ id });
};

let realFetch = globalThis.fetch;
let storiesShown = 0;

async function openDialog({
    canvas,
    userEvent,
}: Pick<StoryContext, 'canvas' | 'userEvent'>) {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('alertdialog');
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    await waitFor(() => expect(cancel).toHaveFocus());
    return { dialog, cancel };
}

async function confirmDelete(
    context: Pick<StoryContext, 'canvas' | 'userEvent'>,
) {
    const { dialog } = await openDialog(context);
    await context.userEvent.click(
        within(dialog).getByRole('button', { name: 'Delete' }),
    );
    const count = context.canvas.getByText('Showing 1–10 of 194 products');
    await waitFor(() => expect(count).toHaveFocus());
    // A real mouse click shows no focus ring, but a simulated one does.
    count.blur();
}

async function expectToast(title: string, description: string) {
    const toasts = within(screen.getByLabelText('Notifications'));
    await expect(await toasts.findByText(title)).toBeInTheDocument();
    // It fades in.
    await waitFor(() => expect(toasts.getByText(description)).toBeVisible());
}

const meta = preview.meta({
    component: DeleteProduct,
    args: {
        product: apple,
        onClose: () => {},
        focusAfterDelete: { current: null },
    },
    // The docs page shows all the stories at once, so the real `fetch` comes back only when the last one is gone.
    beforeEach: () => {
        if (storiesShown === 0) {
            realFetch = globalThis.fetch;
            globalThis.fetch = fakeDummyJson;
            // Without a token, no request is sent.
            setAccessToken('fake');
        }
        storiesShown += 1;
        return () => {
            storiesShown -= 1;
            if (storiesShown === 0) {
                globalThis.fetch = realFetch;
                setAccessToken(null);
            }
        };
    },
    // Stands in for the products page. `product` is the one its button asks about.
    render: function Render({ product }) {
        const [asking, setAsking] = useState<ProductRow | null>(null);
        const countRef = useRef<HTMLParagraphElement>(null);

        return (
            <Toaster>
                <div className="flex flex-col items-start gap-4">
                    <Text
                        ref={countRef}
                        tabIndex={-1}
                        className="text-muted-foreground"
                    >
                        Showing 1–10 of 194 products
                    </Text>
                    <Button
                        variant="outline"
                        onClick={() => setAsking(product)}
                    >
                        Delete
                    </Button>
                </div>
                <DeleteProduct
                    product={asking}
                    onClose={() => setAsking(null)}
                    focusAfterDelete={countRef}
                />
            </Toaster>
        );
    },
});

export const Confirm = meta.story({
    play: async (context) => {
        const { dialog, cancel } = await openDialog(context);
        await expect(dialog).toHaveAccessibleName('Delete Apple?');
        await expect(dialog).toHaveAccessibleDescription(
            'It disappears from the catalog until you refresh the page. DummyJSON does not really delete it.',
        );
        cancel.blur();
    },
});

/** A product created in this session. */
export const ConfirmCreated = meta.story({
    args: { product: bananaBread },
    play: async (context) => {
        const { dialog, cancel } = await openDialog(context);
        await expect(dialog).toHaveAccessibleName('Delete Banana Bread?');
        await expect(dialog).toHaveAccessibleDescription(
            'You created it in this session, so it will be gone for good.',
        );
        cancel.blur();
    },
});

/** The toast comes after the server's answer. */
export const Deleted = meta.story({
    play: async (context) => {
        await confirmDelete(context);
        await expectToast(
            'Product deleted',
            'Apple stays out of the list until you refresh the page.',
        );
    },
});

/** The server refuses, so the product comes back. */
export const NotDeleted = meta.story({
    args: { product: refusedApple },
    play: async (context) => {
        await confirmDelete(context);
        await expectToast(
            'Product not deleted',
            'Apple was put back. Please try again.',
        );
    },
});
