import { expect, fn } from 'storybook/test';
import { Card } from '@/components/ui/card/card';
import preview from '../../../../../.storybook/preview';
import type { ProductResult } from '../../hooks/use-product';
import { ProductLoader } from './product-loader';

const loading: ProductResult = {
    isPending: true,
    notFound: false,
    error: null,
    refetch: fn(),
};

const meta = preview.meta({
    component: ProductLoader,
    args: {
        productsHref: '/',
        // A page puts the form here.
        children: (product) => <Card>{product.title}</Card>,
    },
});

export const Loading = meta.story({
    args: { result: loading },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('status')).toHaveTextContent(
            'Loading product…',
        );
    },
});

export const NotLoaded = meta.story({
    args: {
        result: { ...loading, isPending: false, error: new Error('Offline') },
    },
    play: async ({ args, canvas, userEvent }) => {
        await expect(canvas.getByRole('alert')).toHaveTextContent(
            'Could not load the productCheck your connection and try again.',
        );
        await userEvent.click(
            canvas.getByRole('button', { name: 'Try again' }),
        );
        await expect(args.result.refetch).toHaveBeenCalled();
        await expect(canvas.getByRole('status')).toHaveFocus();
        canvas.getByRole('status').blur();
    },
});

export const NotFound = meta.story({
    args: {
        result: {
            ...loading,
            isPending: false,
            notFound: true,
            error: new Error('Product not found'),
        },
    },
    play: async ({ canvas }) => {
        await expect(
            canvas.getByRole('heading', { name: 'Product not found' }),
        ).toBeVisible();
        await expect(
            canvas.getByText(
                'It may have been deleted, or the address is wrong.',
            ),
        ).toBeVisible();
        await expect(
            canvas.getByRole('link', { name: 'Go to products' }),
        ).toHaveAttribute('href', '/');
    },
});

/** The loader adds nothing of its own around the product. */
export const Loaded = meta.story({
    args: {
        result: {
            ...loading,
            isPending: false,
            product: {
                id: 16,
                title: 'Apple',
                price: 1.99,
                category: 'groceries',
                description: '',
                images: [],
                thumbnail: '',
            },
        },
    },
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Apple')).toBeVisible();
        await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
    },
});
