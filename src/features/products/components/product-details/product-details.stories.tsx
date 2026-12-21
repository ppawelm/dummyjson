import { expect, fn } from 'storybook/test';
import preview from '../../../../../.storybook/preview';
import type { Product, ProductRow } from '../../model/product';
import type { ProductFacts } from '../../model/product-facts';
import { ProductDetails } from './product-details';

// Addresses that hold no image, so the stories show the placeholder, as in Figma, and never use the network.
const noImage = (number: number) => `data:image/webp,${number}`;

const chanel: ProductRow<Product> = {
    id: 11,
    title: 'Chanel Coco Noir Eau De',
    price: 129.99,
    category: 'fragrances',
    description:
        'Coco Noir by Chanel is an elegant and mysterious fragrance, featuring notes of grapefruit, rose, and sandalwood. Perfect for evening occasions.',
    images: [noImage(1), noImage(2), noImage(3)],
    thumbnail: noImage(1),
};
const editedApple: ProductRow<Product> = {
    id: 16,
    title: 'Apple',
    price: 1.99,
    category: 'groceries',
    description: 'Fresh and crisp apples, now from a local farm.',
    images: [noImage(1)],
    thumbnail: noImage(1),
    status: 'edited',
};
const appleFacts: ProductFacts = {
    rating: 4.19,
    stock: 8,
    shippingInformation: 'Ships in 2 weeks',
    warrantyInformation: '3 year warranty',
    returnPolicy: '90 days return policy',
};

const meta = preview.meta({
    component: ProductDetails,
    args: {
        product: editedApple,
        facts: appleFacts,
        categoryName: 'Groceries',
        onRetryFacts: fn(),
        onDelete: fn(),
    },
});

export const Default = meta.story({
    args: {
        product: chanel,
        categoryName: 'Fragrances',
        facts: {
            rating: 4.26,
            stock: 58,
            shippingInformation: 'Ships overnight',
            warrantyInformation: '3 year warranty',
            returnPolicy: 'No return policy',
        },
    },
    play: async ({ args, canvas, userEvent }) => {
        await expect(canvas.getByText('Fragrances')).toBeVisible();
        await expect(canvas.getByText('$129.99')).toBeVisible();
        await expect(canvas.getByLabelText('Details')).toHaveTextContent(
            'Rating4.26 / 5Stock58 leftShippingShips overnightWarranty3 year warrantyReturnsNo return policy',
        );
        await expect(
            canvas.getByRole('link', { name: 'Edit product' }),
        ).toHaveAttribute('href', '/products/11/edit');
        await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
        await expect(args.onDelete).toHaveBeenCalledOnce();
        canvas.getByRole('button', { name: 'Delete' }).blur();
    },
});

/** The "Edited" badge is in the page header, so only the values and the facts show here. */
export const Edited = meta.story({
    play: async ({ canvas }) => {
        await expect(
            canvas.getByText('Fresh and crisp apples, now from a local farm.'),
        ).toBeVisible();
        await expect(canvas.getByLabelText('Details')).toHaveTextContent(
            'Rating4.19 / 5Stock8 leftShippingShips in 2 weeksWarranty3 year warrantyReturns90 days return policy',
        );
    },
});

export const New = meta.story({
    args: {
        product: {
            id: -1,
            title: 'Banana Bread',
            price: 1.25,
            category: 'groceries',
            description: 'Homemade, with walnuts.',
            images: [noImage(1)],
            thumbnail: noImage(1),
            status: 'new',
        },
        facts: undefined,
    },
    play: async ({ canvas }) => {
        await expect(
            canvas.getByText(
                'This product exists only in this tab. Refreshing the page or signing out removes it.',
            ),
        ).toBeVisible();
        await expect(
            canvas.queryByRole('heading', { name: 'Details' }),
        ).toBeNull();
    },
});

export const DetailsLoading = meta.story({
    args: { facts: undefined, factsPending: true },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('status').textContent).toBe(
            'Loading details…',
        );
        await expect(canvas.getByText('$1.99')).toBeVisible();
    },
});

export const DetailsFailed = meta.story({
    args: { facts: undefined, factsFailed: true },
    play: async ({ args, canvas, userEvent }) => {
        const status = canvas.getByRole('status');
        await expect(status.textContent).toBe('Could not load the details.');
        await expect(canvas.getByText('$1.99')).toBeVisible();
        await userEvent.click(
            canvas.getByRole('button', { name: 'Try again' }),
        );
        await expect(args.onRetryFacts).toHaveBeenCalledOnce();
        await expect(status).toHaveFocus();
        status.blur();
    },
});

/** Both buttons can be focused, but do nothing. "Edit product" is still a link. */
export const BeingSaved = meta.story({
    args: { product: { ...editedApple, saving: true } },
    play: async ({ args, canvas, userEvent }) => {
        const edit = canvas.getByRole('link', { name: 'Edit product' });
        const remove = canvas.getByRole('button', { name: 'Delete' });
        await expect(edit).toHaveAttribute('aria-disabled', 'true');
        await expect(remove).toHaveAttribute('aria-disabled', 'true');
        await userEvent.tab();
        await expect(remove).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(args.onDelete).not.toHaveBeenCalled();
        await userEvent.tab();
        await expect(edit).toHaveFocus();
        edit.blur();
    },
});

/** Has no screen of its own in Figma. The form's field has several lines, and the page keeps them. */
export const TwoParagraphs = meta.story({
    args: {
        product: {
            ...editedApple,
            description:
                'Fresh and crisp apples.\n\nNow from a local farm.\nPicked in September.',
        },
    },
    play: async ({ args, canvas }) => {
        // `innerText` is the text as it's shown, so without the style its line breaks would be spaces.
        await expect(
            canvas.getByText(/^Fresh and crisp apples\./).innerText,
        ).toBe(args.product.description);
    },
});

const longWord = 'Unbreakable'.repeat(10);

/** Has no screen of its own in Figma. Words without spaces break, so nothing scrolls sideways at 320 px. */
export const LongTexts = meta.story({
    args: {
        product: {
            ...chanel,
            price: 123456789012345680000,
            description: longWord,
            images: Array.from({ length: 6 }, (_, index) => noImage(index)),
        },
        categoryName: 'Fragrances',
        facts: { ...appleFacts, shippingInformation: longWord },
    },
    play: async ({ canvas }) => {
        await expect(canvas.getAllByText(longWord)).toHaveLength(2);
        const { scrollWidth, clientWidth } = document.documentElement;
        await expect(scrollWidth).toBe(clientWidth);
    },
});
