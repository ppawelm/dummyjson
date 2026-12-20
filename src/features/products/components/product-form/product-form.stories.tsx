import { expect, fn } from 'storybook/test';
import preview from '../../../../../.storybook/preview';
import type { ProductValues } from '../../model/product';
import { ProductForm } from './product-form';

const appleImage =
    'https://cdn.dummyjson.com/product-images/groceries/apple/1.webp';
const apple: ProductValues = {
    title: 'Apple',
    price: 1.99,
    category: 'groceries',
    description:
        'Fresh and crisp apples, perfect for snacking or incorporating into various recipes.',
    images: [appleImage],
};

const meta = preview.meta({
    component: ProductForm,
    args: {
        categories: [
            { slug: 'beauty', name: 'Beauty' },
            { slug: 'fragrances', name: 'Fragrances' },
            { slug: 'groceries', name: 'Groceries' },
        ],
        onRetryCategories: fn(),
        submitLabel: 'Create product',
        savingLabel: 'Creating…',
        onSubmit: fn(),
        cancelHref: '/',
    },
});

export const Empty = meta.story({
    play: async ({ canvas }) => {
        await expect(canvas.getByLabelText(/^Category/)).toHaveDisplayValue(
            'Choose a category',
        );
        await expect(
            canvas.getByRole('group', { name: 'Images' }),
        ).toHaveAccessibleDescription(
            'The first image is the thumbnail in the list.',
        );
        await expect(
            canvas.getByRole('button', { name: 'Create product' }),
        ).toBeVisible();
    },
});

const edit = {
    initialValues: apple,
    submitLabel: 'Save changes',
    savingLabel: 'Saving…',
};

export const Filled = meta.story({
    args: edit,
    play: async ({ args, canvas, userEvent }) => {
        await expect(canvas.getByLabelText(/^Title/)).toHaveValue('Apple');
        await expect(canvas.getByLabelText(/^Category/)).toHaveDisplayValue(
            'Groceries',
        );
        await expect(
            canvas.getByRole('button', { name: 'Save changes' }),
        ).toBeVisible();
        await userEvent.tab();
        await expect(canvas.getByLabelText(/^Title/)).toHaveFocus();
        await expect(args.onSubmit).not.toHaveBeenCalled();
        canvas.getByLabelText(/^Title/).blur();
    },
});

/** Focus goes to the first wrong field. */
export const Errors = meta.story({
    play: async ({ args, canvas, userEvent }) => {
        await userEvent.type(canvas.getByLabelText(/^Price/), '-3');
        await userEvent.type(
            canvas.getByLabelText('Description'),
            'Homemade, with walnuts.',
        );
        await userEvent.type(
            canvas.getByLabelText(/^Image 1 address/),
            'apple.webp',
        );
        await userEvent.click(
            canvas.getByRole('button', { name: 'Create product' }),
        );
        await expect(await canvas.findByText('Enter a title.')).toBeVisible();
        await expect(
            canvas.getByText('The price must be more than 0.'),
        ).toBeVisible();
        await expect(canvas.getByText('Choose a category.')).toBeVisible();
        await expect(
            canvas.getByText(
                'Enter a full address that starts with https:// or http://.',
            ),
        ).toBeVisible();
        await expect(canvas.getByLabelText(/^Title/)).toHaveFocus();
        await expect(args.onSubmit).not.toHaveBeenCalled();
    },
});

export const Saving = meta.story({
    args: { ...edit, saving: true },
    play: async ({ args, canvas, userEvent }) => {
        await expect(
            canvas.getByRole('button', { name: 'Saving…' }),
        ).toHaveAttribute('aria-disabled', 'true');
        const title = canvas.getByLabelText(/^Title/);
        await userEvent.type(title, '{Enter}');
        await expect(args.onSubmit).not.toHaveBeenCalled();
        title.blur();
    },
});

export const CategoriesLoading = meta.story({
    args: { categories: [], categoriesPending: true },
    play: async ({ canvas }) => {
        await expect(canvas.getByLabelText(/^Category/)).toHaveDisplayValue(
            'Loading categories…',
        );
    },
});

export const CategoriesFailed = meta.story({
    args: { categories: [], categoriesFailed: true },
    play: async ({ args, canvas, userEvent }) => {
        const category = canvas.getByLabelText(/^Category/);
        await expect(category).toHaveAccessibleDescription(
            'Could not load the categories.',
        );
        await userEvent.click(
            canvas.getByRole('button', { name: 'Try again' }),
        );
        await expect(args.onRetryCategories).toHaveBeenCalledOnce();
        await expect(category).toHaveFocus();
        category.blur();
    },
});

/** Has no screen of its own in Figma. It shows the space between the rows, and the description next to them. */
export const SeveralImages = meta.story({
    args: {
        ...edit,
        initialValues: {
            ...apple,
            images: [1, 2, 3].map((number) =>
                appleImage.replace('1.webp', `${number}.webp`),
            ),
        },
    },
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(
            canvas.getByRole('button', { name: 'Add image' }),
        );
        await expect(canvas.getByLabelText(/^Image 4 address/)).toHaveFocus();
        await userEvent.click(
            canvas.getByRole('button', { name: 'Remove image 2' }),
        );
        await expect(canvas.getByLabelText(/^Image 2 address/)).toHaveValue(
            appleImage.replace('1.webp', '3.webp'),
        );
        await expect(canvas.getByLabelText(/^Image 3 address/)).toHaveValue('');
        await expect(canvas.queryByLabelText(/^Image 4 address/)).toBeNull();
    },
});
