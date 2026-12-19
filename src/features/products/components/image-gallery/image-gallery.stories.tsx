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
