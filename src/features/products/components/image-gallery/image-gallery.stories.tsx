import { expect } from 'storybook/test';
import preview from '../../../../../.storybook/preview';
import { ImageGallery } from './image-gallery';

const image = (path: string) =>
    `https://cdn.dummyjson.com/product-images/${path}.webp`;

const meta = preview.meta({
    component: ImageGallery,
    args: {
        productTitle: 'Apple',
        images: [
            image('groceries/apple/1'),
            image('groceries/apple/thumbnail'),
        ],
    },
});

export const SeveralImages = meta.story({});

export const OneImage = meta.story({
    args: { images: [image('groceries/apple/1')] },
});

export const NoImages = meta.story({ args: { images: [] } });

/** The small images wrap on phones. */
export const SixImages = meta.story({
    args: {
        images: [
            image('groceries/apple/1'),
            image('groceries/apple/thumbnail'),
            image('groceries/apple/1'),
            image('groceries/apple/thumbnail'),
            image('groceries/apple/1'),
            image('groceries/apple/thumbnail'),
        ],
    },
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(
            canvas.getByRole('button', { name: 'Show image 2' }),
        );
        await expect(
            canvas.getByRole('img', { name: 'Apple, image 2 of 6' }),
        ).toBeVisible();
    },
});

/** Images that don't load keep their place, and show an icon. */
export const BrokenImage = meta.story({
    args: {
        images: [
            '/does-not-exist-1.webp',
            '/does-not-exist-2.webp',
            '/does-not-exist-3.webp',
        ],
    },
});
