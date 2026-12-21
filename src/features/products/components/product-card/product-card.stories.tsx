import { expect } from 'storybook/test';
import preview from '../../../../../.storybook/preview';
import type { Product, ProductRow } from '../../model/product';
import { ProductCard } from './product-card';

const names: Record<string, string> = {
    beauty: 'Beauty',
    groceries: 'Groceries',
};

const apple: ProductRow<Product> = {
    id: 16,
    title: 'Apple',
    description: 'Fresh and crisp apples',
    category: 'groceries',
    price: 1.99,
    images: [],
    thumbnail:
        'https://cdn.dummyjson.com/product-images/groceries/apple/thumbnail.webp',
};

const meta = preview.meta({
    component: ProductCard,
    args: {
        product: apple,
        categoryName: (slug) => names[slug] ?? slug,
        onDelete: () => {},
    },
});

export const Default = meta.story({});

export const New = meta.story({
    args: { product: { ...apple, status: 'new' } },
});

export const Edited = meta.story({
    args: { product: { ...apple, status: 'edited' } },
});

export const LongTitle = meta.story({
    args: {
        product: {
            id: 1,
            title: 'Essence Mascara Lash Princess, extra long and waterproof',
            description: '',
            category: 'beauty',
            price: 9.99,
            images: [],
            thumbnail: '',
            status: 'edited',
        },
    },
});

/** A write is running: Edit and Delete are `aria-disabled` until it settles. */
export const SavingNew = meta.story({
    args: { product: { ...apple, status: 'new', saving: true } },
    play: async ({ canvas }) => {
        await expect(
            canvas.getByRole('link', { name: 'Edit Apple' }),
        ).toHaveAttribute('aria-disabled', 'true');
        await expect(
            canvas.getByRole('button', { name: 'Delete Apple' }),
        ).toHaveAttribute('aria-disabled', 'true');
    },
});

export const SavingEdited = meta.story({
    args: { product: { ...apple, status: 'edited', saving: true } },
});
