import preview from '../../../../../.storybook/preview';
import { ProductCard } from './product-card';

const meta = preview.meta({
    component: ProductCard,
    args: {
        product: {
            id: 16,
            title: 'Apple',
            category: 'groceries',
            price: 1.99,
            thumbnail:
                'https://cdn.dummyjson.com/product-images/groceries/apple/thumbnail.webp',
        },
        onDelete: () => {},
    },
});

export const Default = meta.story({});

export const New = meta.story({ args: { status: 'new' } });

export const Edited = meta.story({ args: { status: 'edited' } });

export const LongTitle = meta.story({
    args: {
        product: {
            id: 1,
            title: 'Essence Mascara Lash Princess, extra long and waterproof',
            category: 'beauty',
            price: 9.99,
            thumbnail: '',
        },
        status: 'edited',
    },
});
