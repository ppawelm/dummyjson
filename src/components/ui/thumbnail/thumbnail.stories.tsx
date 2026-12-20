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

/** As wide as its parent, which is 240 px here. */
export const Large = meta.story({
    args: { size: 'large' },
    decorators: [
        (Story) => (
            <div className="w-60">
                <Story />
            </div>
        ),
    ],
});

export const NoImage = meta.story({
    args: { size: 'medium', src: undefined },
});

export const FailedToLoad = meta.story({
    args: { size: 'medium', src: '/does-not-exist.webp' },
});
