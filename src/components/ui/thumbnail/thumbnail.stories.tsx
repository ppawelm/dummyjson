import { Thumbnail } from '@/components/ui/thumbnail/thumbnail';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Thumbnail,
    args: {
        src: 'https://cdn.dummyjson.com/product-images/groceries/apple/thumbnail.webp',
        alt: 'Apple',
    },
});

export const Small = meta.story({ args: { size: 'small' } });

export const Medium = meta.story({ args: { size: 'medium' } });

export const Selected = meta.story({
    args: { size: 'medium', selected: true },
});

export const Large = meta.story({ args: { size: 'large' } });

export const NoImage = meta.story({
    args: { size: 'medium', src: undefined },
});

export const FailedToLoad = meta.story({
    args: { size: 'medium', src: '/does-not-exist.webp' },
});
